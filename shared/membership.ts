// The paid subscriptions sold on the site itself.
// Paper: every program as a PDF, billed monthly through Stripe.
// The price shown on the pricing page (client/src/data/pricing.ts) must match
// priceInCents here. A test checks it.

export const PAPER_PLAN = {
  id: "paper",
  productId: "paper-subscription",
  name: "Programs on paper",
  description: "Every program as a PDF, sorted by goal. Billed monthly. Cancel any time.",
  priceInCents: 1900,
  currency: "aud",
  interval: "month",
} as const;

// False while the subscription is being set up. While false the pricing page
// shows "Join the list" and only a signed in admin can start a checkout (for
// the test purchase). Turn it on once the PDFs are uploaded and one real
// payment has gone through.
export const PAPER_OPEN = false;

export type MemberStatus = "active" | "trialing" | "past_due" | "canceled" | "unpaid" | "incomplete" | "incomplete_expired" | "paused";

/** Statuses that keep the library open. past_due stays open while Stripe retries the card. */
export function statusGivesAccess(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing" || status === "past_due";
}
