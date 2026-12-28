// The A$249 program rewrite, after payment. Called by the Stripe webhook and by
// the report page when the buyer comes back, so it is safe to call twice.
import { and, eq, isNull } from "drizzle-orm";
import { leadNotes, programChecks, type ProgramCheck } from "../drizzle/schema";
import { CHECK_TITLE, GOALS, REWRITE, STATUS_LABEL, type CheckId, type Program, type Report } from "../shared/programCheck";
import { isTestEmail } from "../shared/testData";
import { ENV } from "./_core/env";
import { notifyOwner } from "./_core/notification";
import { getDb, markLeadConverted } from "./db";
import { sendRewritePaidEmail } from "./email";
import { kitOnPurchase } from "./kit";
import { formatAmount } from "./products";

export const programReportUrl = (t: string) => `${ENV.siteOrigin}/program-check/${t}`;

export const isRewriteSession = (session: any): boolean => session?.metadata?.kind === REWRITE.productId;

/** The report and the week behind it, as plain text for Marin's emails. */
export function summaryOf(r: Report, p: Program): string {
  const checks = (Object.keys(r.checks) as CheckId[]).map(id => `${CHECK_TITLE[id]}: ${STATUS_LABEL[r.checks[id]!.status]}. ${r.checks[id]!.finding}`);
  const days = p.days.map(d => `${d.name}: ${d.items.map(e => (e.minutes ? `${e.name} ${e.minutes} min` : `${e.name} ${e.sets}x${e.reps || "?"}`)).join(", ")}`);
  return [`Goal: ${GOALS[r.goal]}`, ...checks, "", "Their week:", ...days].join("\n");
}

export async function handleRewriteCheckout(session: any): Promise<ProgramCheck | null> {
  if (session.payment_status !== "paid") return null;
  const db = await getDb();
  // Throwing here is logged by the webhook. The report page tries again when the buyer comes back.
  if (!db) throw new Error("Database not available");
  const id = Number(session.metadata?.check_id);
  const amount = formatAmount(session.amount_total ?? 0, session.currency || "aud");
  const alert = (title: string, content: string) => notifyOwner({ title, content }).catch(e => console.warn("[Rewrite] Owner alert failed:", e));

  // Claim it first, so the webhook and the page together send one set of emails.
  const [row] = await db
    .update(programChecks)
    .set({ paidAt: new Date(), stripeSessionId: session.id })
    .where(and(eq(programChecks.id, id), isNull(programChecks.paidAt)))
    .returning();
  if (!row) {
    const [had] = await db.select().from(programChecks).where(eq(programChecks.id, id)).limit(1);
    if (had?.stripeSessionId === session.id) return had;
    await alert(`Check this payment: ${amount}`, `${session.customer_details?.email || session.customer_email || "Someone"} paid for a program rewrite, but ${had ? "that report was already paid for. They may have paid twice, so refund one in Stripe." : "their report could not be found."}\n\nStripe checkout: ${session.id}`);
    return had ?? null;
  }

  const paymentIntent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
  const url = programReportUrl(row.token);
  const test = isTestEmail(row.email);
  const steps: Promise<unknown>[] = [sendRewritePaidEmail({ email: row.email, name: row.name, amountFormatted: amount, reportUrl: url })];
  if (!test) {
    kitOnPurchase(row.email, { product: REWRITE.productId, amount: ((session.amount_total ?? 0) / 100).toFixed(2), date: new Date().toISOString().slice(0, 10), firstName: row.name ?? undefined });
    const summary = row.report && row.program ? summaryOf(row.report as unknown as Report, row.program as unknown as Program) : "No program saved. Ask them for it.";
    steps.push(
      markLeadConverted({ leadId: row.leadId ?? undefined, email: row.email, name: row.name, stripeSessionId: session.id, stripePaymentIntent: paymentIntent, product: REWRITE.productId, amountCents: session.amount_total ?? 0, currency: session.currency || "aud", paidAt: new Date() }),
      alert(`PAID ${amount}: program rewrite for ${row.name || row.email}`, `${row.name ? `${row.name}, ` : ""}${row.email} paid for a program rewrite.\n\nThe page now asks them seven questions. Their answers come to you in a second email. If they do not arrive in a day, write to them.\n\n${summary}\n\nReport: ${url}`),
    );
    if (row.leadId) steps.push(db.insert(leadNotes).values({ leadId: row.leadId, body: `Paid ${amount} for the program rewrite.\n\n${url}` }));
  }
  for (const r of await Promise.allSettled(steps)) if (r.status === "rejected") console.warn("[Rewrite] After payment:", r.reason);
  return row;
}
