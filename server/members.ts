// Members: people who pay for the Basic plan.
//
// How it fits together
// 1. /pricing starts a Stripe subscription checkout (members.checkout).
// 2. Stripe sends the buyer back to /members?session_id=..., which calls
//    members.confirm. That creates the member row and signs them in. The
//    webhook does the same in case they close the tab, and emails a sign in
//    link.
// 3. /members lists every program. A PDF downloads from
//    /api/members/programs/<slug>/pdf, which checks the member cookie and that
//    the subscription still gives access.
// 4. There are no passwords. Signing in on a new device is a link by email.
// 5. PDFs live in private file storage under programs/<slug>.pdf. They are
//    never in the code repository, which is public. Marin (signed in to
//    /admin) uploads them through POST /api/admin/program-pdf/<slug>.

import { raw, type Express, type Request, type Response } from "express";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { members, type Member } from "../drizzle/schema";
import { getDb, markLeadConverted } from "./db";
import { ENV } from "./_core/env";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { notifyOwner } from "./_core/notification";
import { BASIC_PLAN, statusGivesAccess } from "../shared/membership";
import { PROGRAMS } from "../shared/programs";
import { isTestEmail } from "../shared/testData";
import { retrieveSubscription, snapshotSubscription, type SubscriptionSnapshot } from "./stripe";
import { storageGetBuffer, storageList, storagePut } from "./storage";
import { sendMemberLoginEmail, sendMemberWelcomeEmail } from "./email";
import { kitOnPurchase } from "./kit";
import { formatAmount } from "./products";
import { formatDateAu } from "../shared/gifts";

export const MEMBER_COOKIE = "ml_member";
const SESSION_MS = 60 * 24 * 60 * 60 * 1000; // 60 days
const LOGIN_LINK_MS = 30 * 60 * 1000; // 30 minutes
const SYNC_AFTER_MS = 12 * 60 * 60 * 1000; // recheck Stripe after 12 hours

// ─── Tokens ─────────────────────────────────────────────

type TokenKind = "member-session" | "member-login";

function secret() {
  if (!ENV.cookieSecret) throw new Error("JWT_SECRET must be set");
  return new TextEncoder().encode(ENV.cookieSecret);
}

export function normaliseEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function signMemberToken(email: string, kind: TokenKind, ttlMs: number): Promise<string> {
  return new SignJWT({ email: normaliseEmail(email), kind })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime(Math.floor((Date.now() + ttlMs) / 1000))
    .sign(secret());
}

export async function verifyMemberToken(token: string | undefined | null, kind: TokenKind): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.kind !== kind || typeof payload.email !== "string") return null;
    return payload.email;
  } catch {
    return null;
  }
}

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

export async function setMemberCookie(req: Request, res: Response, email: string) {
  const token = await signMemberToken(email, "member-session", SESSION_MS);
  res.cookie(MEMBER_COOKIE, token, { ...getSessionCookieOptions(req), maxAge: SESSION_MS });
}

export function clearMemberCookie(req: Request, res: Response) {
  res.clearCookie(MEMBER_COOKIE, { ...getSessionCookieOptions(req) });
}

export async function loginUrlFor(email: string): Promise<string> {
  const token = await signMemberToken(email, "member-login", LOGIN_LINK_MS);
  return `${ENV.siteOrigin}/api/members/login?token=${encodeURIComponent(token)}`;
}

// ─── Database ───────────────────────────────────────────

export async function getMemberByEmail(email: string): Promise<Member | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(members).where(eq(members.email, normaliseEmail(email))).limit(1);
  return rows[0] ?? null;
}

export async function getMemberBySubscription(subscriptionId: string): Promise<Member | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(members).where(eq(members.stripeSubscriptionId, subscriptionId)).limit(1);
  return rows[0] ?? null;
}

/** Creates the member or updates them from a Stripe subscription. Returns whether the row is new. */
export async function saveMember(data: { email: string; name?: string | null; sub: SubscriptionSnapshot }): Promise<{ member: Member | null; created: boolean }> {
  const db = await getDb();
  if (!db) return { member: null, created: false };
  const email = normaliseEmail(data.email);
  const existing = await getMemberByEmail(email);
  const values = {
    plan: BASIC_PLAN.id,
    status: data.sub.status,
    stripeCustomerId: data.sub.customerId,
    stripeSubscriptionId: data.sub.id,
    currentPeriodEnd: data.sub.currentPeriodEnd,
    cancelAtPeriodEnd: data.sub.cancelAtPeriodEnd,
    syncedAt: new Date(),
  };
  if (existing) {
    const rows = await db
      .update(members)
      .set({ ...values, name: data.name || existing.name })
      .where(eq(members.id, existing.id))
      .returning();
    // A person who subscribes again after cancelling counts as new for the welcome email.
    const created = existing.stripeSubscriptionId !== data.sub.id;
    return { member: rows[0] ?? null, created };
  }
  const rows = await db.insert(members).values({ email, name: data.name || null, ...values }).returning();
  return { member: rows[0] ?? null, created: true };
}

/** Saves why a member cancelled, and that their guarantee refund was used. */
export async function setMemberCancelInfo(memberId: number, info: { reason: string | null; refunded?: boolean }) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(members)
    .set({ ...(info.reason ? { cancelReason: info.reason } : {}), ...(info.refunded ? { refundedAt: new Date() } : {}) })
    .where(eq(members.id, memberId));
}

/** Copies the current state from Stripe when the saved copy is old or the paid period has passed. */
export async function freshMember(member: Member, force = false): Promise<Member> {
  if (!member.stripeSubscriptionId) return member;
  const stale = !member.syncedAt || Date.now() - member.syncedAt.getTime() > SYNC_AFTER_MS;
  const periodPassed = member.currentPeriodEnd ? member.currentPeriodEnd.getTime() < Date.now() : false;
  if (!force && !stale && !periodPassed) return member;
  try {
    const sub = await retrieveSubscription(member.stripeSubscriptionId);
    const saved = await saveMember({ email: member.email, name: member.name, sub });
    return saved.member ?? member;
  } catch (e) {
    console.warn("[Members] Could not refresh from Stripe:", e);
    return member;
  }
}

/** The signed in member, refreshed from Stripe when needed. Null when not signed in. */
export async function memberFromRequest(req: Request): Promise<Member | null> {
  const email = await verifyMemberToken(readCookie(req, MEMBER_COOKIE), "member-session");
  if (!email) return null;
  const member = await getMemberByEmail(email);
  if (!member) return null;
  return freshMember(member);
}

/** Daily job: bring every member that still has access in line with Stripe. */
export async function refreshAllMembers(): Promise<{ checked: number; changed: number }> {
  const db = await getDb();
  if (!db) return { checked: 0, changed: 0 };
  const rows = await db.select().from(members);
  let checked = 0;
  let changed = 0;
  for (const m of rows) {
    if (!m.stripeSubscriptionId || m.status === "canceled" || m.status === "incomplete_expired") continue;
    checked++;
    const after = await freshMember(m, true);
    if (after.status !== m.status || after.cancelAtPeriodEnd !== m.cancelAtPeriodEnd) changed++;
  }
  return { checked, changed };
}

// ─── After a checkout ───────────────────────────────────

/**
 * Called by the webhook and by the return from Stripe. Safe to call twice for
 * the same checkout: the welcome email and the alert go out once.
 */
export async function handleSubscriptionCheckout(session: any): Promise<Member | null> {
  const email: string = session.customer_details?.email || session.customer_email || session.metadata?.customer_email || "";
  const name: string = session.customer_details?.name || session.metadata?.customer_name || "";
  const subscriptionId: string | undefined = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  if (!email || !subscriptionId) {
    console.warn("[Members] Subscription checkout without an email or subscription", session.id);
    return null;
  }
  const sub =
    typeof session.subscription === "object" && session.subscription?.status
      ? snapshotSubscription(session.subscription)
      : await retrieveSubscription(subscriptionId);
  const { member, created } = await saveMember({ email, name, sub });
  if (!created) return member;

  const yearly = session.metadata?.interval === "year";
  const amountCents: number = session.amount_total ?? (yearly ? BASIC_PLAN.yearlyPriceInCents : BASIC_PLAN.priceInCents);
  const currency: string = session.currency || BASIC_PLAN.currency;
  const amountFormatted = formatAmount(amountCents, currency);
  const per = yearly ? "a year" : "a month";

  try {
    await markLeadConverted({
      leadId: Number(session.metadata?.lead_id) || undefined,
      email,
      name: name || null,
      stripeSessionId: session.id,
      stripePaymentIntent: null,
      product: BASIC_PLAN.productId,
      amountCents,
      currency,
      paidAt: new Date(),
    });
  } catch (e) {
    console.warn("[Members] Failed to mark lead converted:", e);
  }

  if (!isTestEmail(email)) {
    kitOnPurchase(email, {
      product: BASIC_PLAN.productId,
      amount: (amountCents / 100).toFixed(2),
      date: new Date().toISOString().slice(0, 10),
      firstName: name || undefined,
    });
  }

  try {
    const giftUntil = session.metadata?.gift_code && sub.currentPeriodEnd ? formatDateAu(sub.currentPeriodEnd) : undefined;
    await sendMemberWelcomeEmail({ email, name, planName: BASIC_PLAN.name, amountFormatted: `${amountFormatted} ${per}`, loginUrl: await loginUrlFor(email), giftUntil });
  } catch (e) {
    console.warn("[Members] Failed to send welcome email:", e);
  }

  if (!isTestEmail(email)) {
    try {
      await notifyOwner({
        title: `New subscriber: ${BASIC_PLAN.name}, ${amountFormatted} ${per}`,
        content: `Customer: ${name || "N/A"}\nEmail: ${email}\nPlan: ${BASIC_PLAN.name}\nAmount: ${amountFormatted} ${per}\nSubscription: ${sub.id}\nTime: ${new Date().toISOString()}`,
      });
    } catch (e) {
      console.warn("[Members] Failed to notify owner:", e);
    }
  }
  return member;
}

/** Webhook: a subscription changed or ended in Stripe. */
export async function handleSubscriptionChanged(subscription: any): Promise<void> {
  const member = await getMemberBySubscription(subscription.id);
  if (!member) return;
  await saveMember({ email: member.email, name: member.name, sub: snapshotSubscription(subscription) });
}

// ─── Sign in link ───────────────────────────────────────

const linkRequests = new Map<string, { count: number; resetAt: number }>();

function tooManyLinkRequests(key: string): boolean {
  const now = Date.now();
  const entry = linkRequests.get(key);
  if (!entry || now > entry.resetAt) {
    linkRequests.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return false;
  }
  entry.count++;
  return entry.count > 5;
}

/** Emails a sign in link when the address belongs to a member. Says nothing either way. */
export async function requestLoginLink(emailRaw: string, ip: string): Promise<void> {
  const email = normaliseEmail(emailRaw);
  if (tooManyLinkRequests(`${ip}|${email}`)) return;
  const member = await getMemberByEmail(email);
  if (!member) return;
  await sendMemberLoginEmail({ email, name: member.name, loginUrl: await loginUrlFor(email) });
}

// ─── Program PDFs ───────────────────────────────────────

export function programPdfKey(slug: string) {
  return `programs/${slug}.pdf`;
}

let pdfListCache: { at: number; slugs: Set<string> } | null = null;

/** Which programs have a PDF uploaded. Cached for a minute. */
export async function uploadedProgramSlugs(force = false): Promise<Set<string>> {
  if (!force && pdfListCache && Date.now() - pdfListCache.at < 60_000) return pdfListCache.slugs;
  const slugs = new Set<string>();
  try {
    for (const key of await storageList("programs/")) {
      const m = key.match(/^programs\/(.+)\.pdf$/);
      if (m) slugs.add(m[1]);
    }
  } catch (e) {
    console.warn("[Members] Could not list program PDFs:", e);
  }
  pdfListCache = { at: Date.now(), slugs };
  return slugs;
}

/** What the member page shows: every program, and whether its PDF is ready. */
export async function libraryForMember() {
  const ready = await uploadedProgramSlugs();
  return PROGRAMS.map(p => ({ slug: p.slug, name: p.name, section: p.section, weeks: p.weeks, line: p.line, ready: ready.has(p.slug) }));
}

async function isAdmin(req: Request): Promise<boolean> {
  try {
    const user = await sdk.authenticateRequest(req);
    return user.role === "admin";
  } catch {
    return false;
  }
}

export function registerMemberRoutes(app: Express) {
  // The link from the welcome and sign in emails.
  app.get("/api/members/login", async (req: Request, res: Response) => {
    const email = await verifyMemberToken(typeof req.query.token === "string" ? req.query.token : "", "member-login");
    if (!email || !(await getMemberByEmail(email))) {
      res.redirect(302, "/members?link=expired");
      return;
    }
    await setMemberCookie(req, res, email);
    res.redirect(302, "/members");
  });

  // A program PDF, for members whose subscription gives access. Admin can open them too.
  app.get("/api/members/programs/:slug/pdf", async (req: Request, res: Response) => {
    const program = PROGRAMS.find(p => p.slug === req.params.slug);
    if (!program) {
      res.status(404).send("Program not found");
      return;
    }
    const admin = await isAdmin(req);
    if (!admin) {
      const member = await memberFromRequest(req);
      if (!member) {
        res.redirect(302, "/members");
        return;
      }
      if (!statusGivesAccess(member.status)) {
        res.redirect(302, "/members");
        return;
      }
    }
    const file = await storageGetBuffer(programPdfKey(program.slug)).catch(() => null);
    if (!file) {
      res.status(404).send("This program is not ready as a PDF yet.");
      return;
    }
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${program.slug}.pdf"`);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Robots-Tag", "noindex");
    res.send(file);
  });

  // Admin: which PDFs are uploaded.
  app.get("/api/admin/program-pdfs", async (req: Request, res: Response) => {
    if (!(await isAdmin(req))) {
      res.status(403).json({ error: "Admin only" });
      return;
    }
    const ready = await uploadedProgramSlugs(true);
    res.json({ programs: PROGRAMS.map(p => ({ slug: p.slug, name: p.name, ready: ready.has(p.slug) })) });
  });

  // Admin: upload or replace one program PDF. Body is the PDF itself.
  app.post(
    "/api/admin/program-pdf/:slug",
    raw({ type: ["application/pdf", "application/octet-stream"], limit: "40mb" }),
    async (req: Request, res: Response) => {
      if (!(await isAdmin(req))) {
        res.status(403).json({ error: "Admin only" });
        return;
      }
      const program = PROGRAMS.find(p => p.slug === req.params.slug);
      if (!program) {
        res.status(404).json({ error: "Unknown program" });
        return;
      }
      const body = req.body as Buffer;
      if (!Buffer.isBuffer(body) || body.length < 1000 || body.subarray(0, 5).toString("latin1") !== "%PDF-") {
        res.status(400).json({ error: "The file is not a PDF" });
        return;
      }
      await storagePut(programPdfKey(program.slug), body, "application/pdf");
      pdfListCache = null;
      res.json({ ok: true, slug: program.slug, bytes: body.length });
    },
  );
}
