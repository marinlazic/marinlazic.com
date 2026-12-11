// The paid subscription sold on the site itself.
// Basic: a 4 week program built from the person's goals, delivered as a PDF,
// with a check in in week 4 and a new program every 4 weeks. Billed through
// Stripe by the month or by the year.
// The prices shown on the pricing page (client/src/data/pricing.ts) must match
// the cents here. A test checks it.

export const BASIC_PLAN = {
  id: "basic",
  productId: "basic-subscription",
  name: "Basic",
  description: "A 4 week program built from your goals, as a PDF. A new one every 4 weeks. Cancel any time.",
  currency: "aud",
  // Monthly.
  priceInCents: 3900,
  // One year paid up front: 12 months for the price of 10.
  yearlyPriceInCents: 39000,
} as const;

export type BillingInterval = "month" | "year";

export function basicPriceInCents(interval: BillingInterval): number {
  return interval === "year" ? BASIC_PLAN.yearlyPriceInCents : BASIC_PLAN.priceInCents;
}

// False while the subscription is being set up. While false the pricing page
// shows "Join the list" and only a signed in admin can start a checkout (for
// the test purchase). Turn it on once the program builder works and one real
// payment has gone through.
export const BASIC_OPEN = true;

// Money back on the first payment if asked for within this many days of joining.
export const GUARANTEE_DAYS = 14;

/** The last moment a member can ask for their money back, or null when the guarantee is used or over. */
export function guaranteeEndsAt(m: { createdAt: Date | string; refundedAt?: Date | string | null; status: string }): Date | null {
  if (m.refundedAt) return null;
  if (!statusGivesAccess(m.status)) return null;
  const end = new Date(new Date(m.createdAt).getTime() + GUARANTEE_DAYS * 24 * 3600 * 1000);
  return end.getTime() > Date.now() ? end : null;
}

export type MemberStatus = "active" | "trialing" | "past_due" | "canceled" | "unpaid" | "incomplete" | "incomplete_expired" | "paused";

/** Statuses that keep the member area open. past_due stays open while Stripe retries the card. */
export function statusGivesAccess(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing" || status === "past_due";
}
