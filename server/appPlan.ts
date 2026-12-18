// Programs in the app: the server side of the flow in shared/appPlan.ts.
//
// After payment (the welcome page or the Stripe webhook, whichever is first):
// - an app_members row is created or updated
// - one app spot is taken off the count on /admin/system
// - the lead is marked converted, Kit tags purchased and client-app
// - the member gets the welcome email: answer a few questions, add their WhatsApp
// - Marin gets an alert
// When the program is picked, Marin gets an alert that says what to do in
// Bridge, with a link to press once the invite is sent. That press emails the
// member "you're set up" with the steps to sign in.

import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { appMembers, type AppMember } from "../drizzle/schema";
import { getDb, markLeadConverted } from "./db";
import { ENV } from "./_core/env";
import { notifyOwner } from "./_core/notification";
import { APP_PLAN, APP_SETUP_TIME, appIntakeLines, appProgramName, PICK_FOR_ME, type AppIntake } from "../shared/appPlan";
import { seatsLeft } from "../shared/appSeats";
import { isTestEmail } from "../shared/testData";
import { retrieveSubscription, snapshotSubscription, type SubscriptionSnapshot } from "./stripe";
import { kitOnAppStart } from "./kit";
import { sendAppIntakeReceivedEmail, sendAppReadyEmail, sendAppWelcomeEmail } from "./email";
import { formatAmount } from "./products";
import { readAppSeats, writeAppSeats } from "./appSeats";

const LINK_MS = 90 * 24 * 60 * 60 * 1000; // 90 days

type TokenKind = "app-intake" | "app-setup";

function normaliseEmail(email: string) {
  return email.trim().toLowerCase();
}

function secret() {
  if (!ENV.cookieSecret) throw new Error("JWT_SECRET must be set");
  return new TextEncoder().encode(ENV.cookieSecret);
}

export async function signAppToken(email: string, kind: TokenKind = "app-intake"): Promise<string> {
  return new SignJWT({ email: normaliseEmail(email), kind })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime(Math.floor((Date.now() + LINK_MS) / 1000))
    .sign(secret());
}

export async function verifyAppToken(token: string | null | undefined, kind: TokenKind = "app-intake"): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.kind !== kind || typeof payload.email !== "string") return null;
    return payload.email;
  } catch {
    return null;
  }
}

export async function appIntakeUrlFor(email: string): Promise<string> {
  return `${ENV.siteOrigin}/app/welcome?t=${encodeURIComponent(await signAppToken(email))}`;
}

export async function appSetupUrlFor(email: string): Promise<string> {
  return `${ENV.siteOrigin}/app/setup-done?t=${encodeURIComponent(await signAppToken(email, "app-setup"))}`;
}

// ─── Spots ──────────────────────────────────────────────

/** True while there is a Bridge seat to sell. */
export async function appSpotsOpen(): Promise<boolean> {
  return seatsLeft(await readAppSeats()) > 0;
}

/** A new member takes one Bridge seat. Returns the spots left after. */
async function takeAppSpot(): Promise<number> {
  const s = await readAppSeats();
  const next = await writeAppSeats({ total: s.total, used: Math.min(s.total, s.used + 1) });
  return seatsLeft(next);
}

// ─── Members ────────────────────────────────────────────

export async function getAppMemberByEmail(email: string): Promise<AppMember | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(appMembers).where(eq(appMembers.email, normaliseEmail(email))).limit(1);
  return rows[0] ?? null;
}

async function getAppMemberBySubscription(subscriptionId: string): Promise<AppMember | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(appMembers).where(eq(appMembers.stripeSubscriptionId, subscriptionId)).limit(1);
  return rows[0] ?? null;
}

/** Creates or updates the member. created is true the first time this subscription is seen. */
export async function saveAppMember(data: { email: string; name?: string | null; sub: SubscriptionSnapshot }): Promise<{ member: AppMember | null; created: boolean }> {
  const db = await getDb();
  if (!db) return { member: null, created: false };
  const email = normaliseEmail(data.email);
  const existing = await getAppMemberByEmail(email);
  const values = {
    status: data.sub.status,
    stripeCustomerId: data.sub.customerId,
    stripeSubscriptionId: data.sub.id,
    currentPeriodEnd: data.sub.currentPeriodEnd,
    cancelAtPeriodEnd: data.sub.cancelAtPeriodEnd,
  };
  if (existing) {
    const rows = await db
      .update(appMembers)
      .set({ ...values, name: data.name || existing.name })
      .where(eq(appMembers.id, existing.id))
      .returning();
    return { member: rows[0] ?? null, created: existing.stripeSubscriptionId !== data.sub.id };
  }
  const rows = await db.insert(appMembers).values({ email, name: data.name || null, ...values }).returning();
  return { member: rows[0] ?? null, created: true };
}

/** True when a Stripe checkout session or subscription is for Programs in the app. */
export function isAppSession(obj: any): boolean {
  return obj?.metadata?.plan === APP_PLAN.id;
}

/** After a paid app checkout. Safe to call twice: the emails, alert and spot count happen once. */
export async function handleAppCheckout(session: any): Promise<AppMember | null> {
  const email: string = session.customer_details?.email || session.customer_email || "";
  const name: string = session.customer_details?.name || "";
  const subscriptionId: string | undefined = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  if (!email || !subscriptionId) {
    console.warn("[App plan] Checkout without an email or subscription", session.id);
    return null;
  }
  const sub =
    typeof session.subscription === "object" && session.subscription?.status
      ? snapshotSubscription(session.subscription)
      : await retrieveSubscription(subscriptionId);
  const { member, created } = await saveAppMember({ email, name, sub });
  if (!created) return member;

  const amountCents: number = session.amount_total ?? APP_PLAN.priceInCents;
  const currency: string = session.currency || APP_PLAN.currency;
  const amountFormatted = `${formatAmount(amountCents, currency)} a month`;
  const test = isTestEmail(email);

  try {
    await markLeadConverted({
      leadId: Number(session.metadata?.lead_id) || undefined,
      email,
      name: name || null,
      stripeSessionId: session.id,
      stripePaymentIntent: null,
      product: APP_PLAN.productId,
      amountCents,
      currency,
      paidAt: new Date(),
    });
  } catch (e) {
    console.warn("[App plan] Failed to mark lead converted:", e);
  }

  let left: number | null = null;
  if (!test) {
    left = await takeAppSpot().catch(e => {
      console.warn("[App plan] Failed to update spots:", e);
      return null;
    });
    kitOnAppStart(email, {
      product: APP_PLAN.productId,
      amount: (amountCents / 100).toFixed(2),
      date: new Date().toISOString().slice(0, 10),
      firstName: name || undefined,
    });
  }

  try {
    await sendAppWelcomeEmail({ email, name, amountFormatted, formUrl: await appIntakeUrlFor(email) });
  } catch (e) {
    console.warn("[App plan] Failed to send welcome email:", e);
  }

  if (!test) {
    notifyOwner({
      title: `New app member: ${name || email}, ${amountFormatted}`,
      content: [
        `Name: ${name || "N/A"}`,
        `Email: ${email}`,
        `Plan: ${APP_PLAN.name}`,
        `Amount: ${amountFormatted}`,
        `Subscription: ${sub.id}`,
        ...(left === null ? [] : [`App spots left: ${left}`]),
        "",
        "Nothing to do yet. They're answering a few questions, with their WhatsApp number.",
        "When they answer, you get a second email with their number so you can say hello and pick their program.",
      ].join("\n"),
    }).catch(e => console.warn("[App plan] Failed to notify owner:", e));
  }
  return member;
}

/** Webhook: an app subscription changed or ended in Stripe. */
export async function handleAppSubscriptionChanged(subscription: any): Promise<boolean> {
  const member = await getAppMemberBySubscription(subscription.id);
  if (!member) return false;
  const sub = snapshotSubscription(subscription);
  await saveAppMember({ email: member.email, name: member.name, sub });
  const ended = sub.status === "canceled" && member.status !== "canceled";
  const failing = sub.status === "past_due" && member.status !== "past_due";
  if (ended && !isTestEmail(member.email)) {
    // The Bridge seat comes back once Marin removes them from his team.
    const s = await readAppSeats().catch(() => null);
    if (s) await writeAppSeats({ total: s.total, used: Math.max(0, s.used - 1) }).catch(() => {});
  }
  if ((ended || failing) && !isTestEmail(member.email)) {
    const appEmail = (member.intake as Partial<AppIntake> | null)?.appEmail || member.email;
    notifyOwner({
      title: ended ? `App plan ended: ${member.name || member.email}` : `App plan payment failed: ${member.name || member.email}`,
      content: ended
        ? `Email: ${member.email}\nStatus in Stripe: ${sub.status}\nSubscription: ${sub.id}\n\nTo do: remove ${appEmail} from your Bridge team. The spot count on the site has gone back up by 1.`
        : `Email: ${member.email}\nStatus in Stripe: ${sub.status}\nSubscription: ${sub.id}\n\nStripe retries the card. Nothing to do yet.`,
    }).catch(() => {});
  }
  return true;
}

// ─── The program pick ───────────────────────────────────

export async function saveAppIntake(email: string, intake: AppIntake): Promise<AppMember | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const member = await getAppMemberByEmail(email);
  if (!member) return null;
  const first = !member.intakeAt;
  const rows = await db
    .update(appMembers)
    .set({ intake: intake as unknown as Record<string, unknown>, intakeAt: new Date(), name: intake.name || member.name })
    .where(eq(appMembers.id, member.id))
    .returning();

  const programName = appProgramName(intake.program);
  if (!isTestEmail(member.email)) {
    const body = appIntakeLines(intake)
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n");
    const pick = intake.program === PICK_FOR_ME ? "They aren't sure which program yet." : `They like the look of ${programName}.`;
    notifyOwner({
      title: `${first ? "Say hello on WhatsApp" : "Answers changed"}: ${intake.name}`,
      content: [
        `To do ${APP_SETUP_TIME}:`,
        `1. Message them on WhatsApp: ${intake.whatsapp}. Say hello and ask what they want. ${pick}`,
        `2. Pick the right program. In Bridge, invite ${intake.appEmail} to your team and assign it.`,
        `3. Press this link once the invite is sent. It emails them the sign in steps:`,
        await appSetupUrlFor(member.email),
        "",
        body,
        "",
        `Paying email: ${member.email}`,
      ].join("\n"),
    }).catch(e => console.warn("[App plan] Failed to send answers to owner:", e));
  }
  if (first) {
    sendAppIntakeReceivedEmail({ email: member.email, name: intake.name, appEmail: intake.appEmail, programName }).catch(e =>
      console.warn("[App plan] Failed to send intake receipt:", e),
    );
  }
  return rows[0] ?? null;
}

// ─── Marin: invite sent ─────────────────────────────────

/** Marks the member as set up and emails them the sign in steps. Safe to call twice. */
export async function markAppSetupDone(email: string): Promise<{ member: AppMember | null; already: boolean }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const member = await getAppMemberByEmail(email);
  if (!member) return { member: null, already: false };
  if (member.setupAt) return { member, already: true };
  const rows = await db.update(appMembers).set({ setupAt: new Date() }).where(eq(appMembers.id, member.id)).returning();
  const intake = member.intake as Partial<AppIntake> | null;
  await sendAppReadyEmail({
    email: member.email,
    name: intake?.name || member.name,
    appEmail: intake?.appEmail || member.email,
    programName: intake?.program ? appProgramName(intake.program) : "your program",
  }).catch(e => console.warn("[App plan] Failed to send ready email:", e));
  return { member: rows[0] ?? member, already: false };
}
