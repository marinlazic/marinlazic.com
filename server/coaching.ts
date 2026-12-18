// 1:1 online coaching clients: the server side of the flow in shared/coaching.ts.
//
// After payment (the welcome page or the Stripe webhook, whichever is first):
// - a coaching_clients row is created or updated
// - the lead is marked converted, Kit tags purchased and client-1to1
// - the client gets the welcome email with a link to the start questions
// - Marin gets an alert
// When the start questions are answered, Marin gets every answer by email and
// the client gets a short "got it, here is what happens next".

import { SignJWT, jwtVerify } from "jose";
import { desc, eq, sql } from "drizzle-orm";
import { assessmentProgress, assessmentReports, coachingClients, type CoachingClient } from "../drizzle/schema";
import { getDb, markLeadConverted } from "./db";
import { ENV } from "./_core/env";
import { notifyOwner } from "./_core/notification";
import { COACHING_PLAN, intakeLines, type Intake } from "../shared/coaching";
import { isTestEmail } from "../shared/testData";
import { retrieveSubscription, snapshotSubscription, type SubscriptionSnapshot } from "./stripe";
import { kitOnCoachingStart } from "./kit";
import { sendCoachingIntakeReceivedEmail, sendCoachingWelcomeEmail } from "./email";
import { formatAmount } from "./products";
import { formatDateAu } from "../shared/gifts";

const INTAKE_LINK_MS = 60 * 24 * 60 * 60 * 1000; // 60 days

function normaliseEmail(email: string) {
  return email.trim().toLowerCase();
}

// ─── The link to the start questions ────────────────────

function secret() {
  if (!ENV.cookieSecret) throw new Error("JWT_SECRET must be set");
  return new TextEncoder().encode(ENV.cookieSecret);
}

export async function signIntakeToken(email: string): Promise<string> {
  return new SignJWT({ email: normaliseEmail(email), kind: "coaching-intake" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime(Math.floor((Date.now() + INTAKE_LINK_MS) / 1000))
    .sign(secret());
}

export async function verifyIntakeToken(token: string | null | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.kind !== "coaching-intake" || typeof payload.email !== "string") return null;
    return payload.email;
  } catch {
    return null;
  }
}

export async function intakeUrlFor(email: string): Promise<string> {
  return `${ENV.siteOrigin}/coaching/welcome?t=${encodeURIComponent(await signIntakeToken(email))}`;
}

// ─── Clients ────────────────────────────────────────────

export async function getCoachingClientByEmail(email: string): Promise<CoachingClient | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(coachingClients).where(eq(coachingClients.email, normaliseEmail(email))).limit(1);
  return rows[0] ?? null;
}

async function getCoachingClientBySubscription(subscriptionId: string): Promise<CoachingClient | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(coachingClients).where(eq(coachingClients.stripeSubscriptionId, subscriptionId)).limit(1);
  return rows[0] ?? null;
}

/** Creates or updates the client. created is true the first time this subscription is seen. */
export async function saveCoachingClient(data: { email: string; name?: string | null; sub: SubscriptionSnapshot }): Promise<{ client: CoachingClient | null; created: boolean }> {
  const db = await getDb();
  if (!db) return { client: null, created: false };
  const email = normaliseEmail(data.email);
  const existing = await getCoachingClientByEmail(email);
  const values = {
    status: data.sub.status,
    stripeCustomerId: data.sub.customerId,
    stripeSubscriptionId: data.sub.id,
    currentPeriodEnd: data.sub.currentPeriodEnd,
    cancelAtPeriodEnd: data.sub.cancelAtPeriodEnd,
  };
  if (existing) {
    const rows = await db
      .update(coachingClients)
      .set({ ...values, name: data.name || existing.name })
      .where(eq(coachingClients.id, existing.id))
      .returning();
    return { client: rows[0] ?? null, created: existing.stripeSubscriptionId !== data.sub.id };
  }
  const rows = await db.insert(coachingClients).values({ email, name: data.name || null, ...values }).returning();
  return { client: rows[0] ?? null, created: true };
}

/** True when a Stripe checkout session or subscription is for 1:1 coaching. */
export function isCoachingSession(obj: any): boolean {
  return obj?.metadata?.plan === COACHING_PLAN.id;
}

/** After a paid coaching checkout. Safe to call twice: the emails and alert go out once. */
export async function handleCoachingCheckout(session: any): Promise<CoachingClient | null> {
  const email: string = session.customer_details?.email || session.customer_email || "";
  const name: string = session.customer_details?.name || "";
  const subscriptionId: string | undefined = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  if (!email || !subscriptionId) {
    console.warn("[Coaching] Checkout without an email or subscription", session.id);
    return null;
  }
  const sub =
    typeof session.subscription === "object" && session.subscription?.status
      ? snapshotSubscription(session.subscription)
      : await retrieveSubscription(subscriptionId);
  const { client, created } = await saveCoachingClient({ email, name, sub });
  if (!created) return client;

  const amountCents: number = session.amount_total ?? COACHING_PLAN.priceInCents;
  const currency: string = session.currency || COACHING_PLAN.currency;
  const amountFormatted = `${formatAmount(amountCents, currency)} a month`;
  const test = isTestEmail(email);

  try {
    await markLeadConverted({
      leadId: Number(session.metadata?.lead_id) || undefined,
      email,
      name: name || null,
      stripeSessionId: session.id,
      stripePaymentIntent: null,
      product: COACHING_PLAN.productId,
      amountCents,
      currency,
      paidAt: new Date(),
    });
  } catch (e) {
    console.warn("[Coaching] Failed to mark lead converted:", e);
  }

  if (!test) {
    kitOnCoachingStart(email, {
      product: COACHING_PLAN.productId,
      amount: (amountCents / 100).toFixed(2),
      date: new Date().toISOString().slice(0, 10),
      firstName: name || undefined,
    });
  }

  try {
    const giftUntil = session.metadata?.gift_code && sub.currentPeriodEnd ? formatDateAu(sub.currentPeriodEnd) : undefined;
    await sendCoachingWelcomeEmail({ email, name, amountFormatted, formUrl: await intakeUrlFor(email), giftUntil });
  } catch (e) {
    console.warn("[Coaching] Failed to send welcome email:", e);
  }

  if (!test) {
    notifyOwner({
      title: `New 1:1 client: ${name || email}, ${amountFormatted}`,
      content: `Name: ${name || "N/A"}\nEmail: ${email}\nPlan: ${COACHING_PLAN.name}\nAmount: ${amountFormatted}\nSubscription: ${sub.id}\n\nThey have the start questions link. Their answers come to you by email when they send them.`,
    }).catch(e => console.warn("[Coaching] Failed to notify owner:", e));
  }
  return client;
}

/** Webhook: a coaching subscription changed or ended in Stripe. */
export async function handleCoachingSubscriptionChanged(subscription: any): Promise<boolean> {
  const client = await getCoachingClientBySubscription(subscription.id);
  if (!client) return false;
  const sub = snapshotSubscription(subscription);
  await saveCoachingClient({ email: client.email, name: client.name, sub });
  const ended = sub.status === "canceled" && client.status !== "canceled";
  const failing = sub.status === "past_due" && client.status !== "past_due";
  if ((ended || failing) && !isTestEmail(client.email)) {
    notifyOwner({
      title: ended ? `1:1 coaching ended: ${client.name || client.email}` : `1:1 coaching payment failed: ${client.name || client.email}`,
      content: `Email: ${client.email}\nStatus in Stripe: ${sub.status}\nSubscription: ${sub.id}`,
    }).catch(() => {});
  }
  return true;
}

// ─── The start questions ────────────────────────────────

export async function saveIntake(email: string, intake: Intake): Promise<CoachingClient | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const client = await getCoachingClientByEmail(email);
  if (!client) return null;
  const first = !client.intakeAt;
  const rows = await db
    .update(coachingClients)
    .set({ intake: intake as unknown as Record<string, unknown>, intakeAt: new Date(), name: intake.name || client.name })
    .where(eq(coachingClients.id, client.id))
    .returning();

  if (!isTestEmail(client.email)) {
    const body = intakeLines(intake)
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n");
    notifyOwner({
      title: `${first ? "Start questions" : "Start questions updated"}: ${intake.name}`,
      content: `${body}\n\nPaying email: ${client.email}\nNext: message them on WhatsApp (${intake.whatsapp}), send the Bridge invite to ${intake.appEmail} within 2 days, first 2 weeks in the app within 5 days.`,
    }).catch(e => console.warn("[Coaching] Failed to send answers to owner:", e));
  }
  if (first) {
    sendCoachingIntakeReceivedEmail({ email: client.email, name: intake.name, appEmail: intake.appEmail }).catch(e =>
      console.warn("[Coaching] Failed to send intake receipt:", e),
    );
  }
  return rows[0] ?? null;
}

// ─── Assessment answers, so the start questions don't ask twice ─────

/** The person's latest assessment answers: the saved report, else their progress. */
export async function getAssessmentAnswers(email: string): Promise<Record<string, unknown> | null> {
  const db = await getDb();
  if (!db) return null;
  const key = email.trim().toLowerCase();
  const [report] = await db
    .select({ answers: assessmentReports.answers })
    .from(assessmentReports)
    .where(sql`lower(${assessmentReports.email}) = ${key}`)
    .orderBy(desc(assessmentReports.createdAt))
    .limit(1);
  if (report?.answers) return report.answers;
  const [progress] = await db
    .select({ answers: assessmentProgress.answers })
    .from(assessmentProgress)
    .where(sql`lower(${assessmentProgress.email}) = ${key}`)
    .orderBy(desc(assessmentProgress.lastActivityAt))
    .limit(1);
  if (!progress?.answers) return null;
  try {
    return JSON.parse(progress.answers) as Record<string, unknown>;
  } catch {
    return null;
  }
}
