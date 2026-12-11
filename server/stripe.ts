import Stripe from "stripe";
import { PRODUCTS } from "./products";
import { BASIC_PLAN, basicPriceInCents, type BillingInterval } from "../shared/membership";
import { COACHING_PLAN } from "../shared/coaching";

// Initialize Stripe with the secret key
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

let stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripe) {
    if (!stripeSecretKey) {
      throw new Error("STRIPE_SECRET_KEY is not configured. Please set it in Settings → Payment.");
    }
    stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2025-02-24.acacia" as any,
    });
  }
  return stripe;
}

export interface CreateCheckoutParams {
  productId: keyof typeof PRODUCTS;
  customerEmail: string;
  customerName?: string;
  assessmentId?: string;
  leadId?: number;
  origin: string;
  metadata?: Record<string, string>;
}

export async function createCheckoutSession(params: CreateCheckoutParams) {
  const s = getStripe();
  const product = PRODUCTS[params.productId];

  if (!product) {
    throw new Error(`Unknown product: ${params.productId}`);
  }

  const session = await s.checkout.sessions.create({
    mode: product.mode,
    payment_method_types: ["card"],
    allow_promotion_codes: true,
    customer_email: params.customerEmail,
    line_items: [
      {
        price_data: {
          currency: product.currency,
          product_data: {
            name: product.name,
            description: product.description,
          },
          unit_amount: product.priceInCents,
        },
        quantity: 1,
      },
    ],
    success_url: `${params.origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${params.origin}/payment/cancel`,
    metadata: {
      product_id: product.id,
      customer_email: params.customerEmail,
      customer_name: params.customerName || "",
      assessment_id: params.assessmentId || "",
      lead_id: params.leadId ? String(params.leadId) : "",
      ...params.metadata,
    },
  });

  return { url: session.url, sessionId: session.id };
}

export async function retrieveCheckoutSession(sessionId: string) {
  const s = getStripe();
  return s.checkout.sessions.retrieve(sessionId);
}

export function constructWebhookEvent(payload: Buffer, signature: string) {
  const s = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not configured.");
  }
  return s.webhooks.constructEvent(payload, signature, webhookSecret);
}

// ─── Subscriptions (the Basic plan) ─────────────────────

/** Starts a subscription checkout for the Basic plan, billed by the month or by the year. */
export async function createBasicSubscriptionCheckout(params: { origin: string; interval: BillingInterval; customerEmail?: string; leadId?: number }) {
  const s = getStripe();
  const meta = { product_id: BASIC_PLAN.productId, plan: BASIC_PLAN.id, interval: params.interval, lead_id: params.leadId ? String(params.leadId) : "" };
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    allow_promotion_codes: true,
    ...(params.customerEmail ? { customer_email: params.customerEmail } : {}),
    line_items: [
      {
        price_data: {
          currency: BASIC_PLAN.currency,
          product_data: { name: BASIC_PLAN.name, description: BASIC_PLAN.description },
          unit_amount: basicPriceInCents(params.interval),
          recurring: { interval: params.interval },
        },
        quantity: 1,
      },
    ],
    subscription_data: { metadata: meta },
    metadata: meta,
    custom_text: { submit: { message: "14 day money-back guarantee on your first payment. Cancel any time from your member page." } },
    success_url: `${params.origin}/members?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${params.origin}/pricing#basic`,
  });
  return { url: session.url, sessionId: session.id };
}

// ─── Subscriptions (1:1 online coaching) ────────────────

/** Starts the monthly subscription for 1:1 online coaching. */
export async function createCoachingCheckout(params: { origin: string; customerEmail?: string; leadId?: number }) {
  const s = getStripe();
  const meta = { product_id: COACHING_PLAN.productId, plan: COACHING_PLAN.id, interval: "month", lead_id: params.leadId ? String(params.leadId) : "" };
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    ...(params.customerEmail ? { customer_email: params.customerEmail } : {}),
    line_items: [
      {
        price_data: {
          currency: COACHING_PLAN.currency,
          product_data: { name: COACHING_PLAN.name, description: COACHING_PLAN.description },
          unit_amount: COACHING_PLAN.priceInCents,
          recurring: { interval: "month" },
        },
        quantity: 1,
      },
    ],
    subscription_data: { metadata: meta },
    metadata: meta,
    custom_text: {
      submit: {
        message: `Online coaching. Billed monthly, ${COACHING_PLAN.minMonths} month minimum, then month to month. To stop after that, reply to any of my emails.`,
      },
    },
    success_url: `${params.origin}/coaching/welcome?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${params.origin}/coaching/start`,
  });
  return { url: session.url, sessionId: session.id };
}

/** The parts of a Stripe subscription the site keeps. */
export type SubscriptionSnapshot = {
  id: string;
  customerId: string | null;
  status: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

export function snapshotSubscription(sub: any): SubscriptionSnapshot {
  // Newer Stripe API versions keep the period on the item, older ones on the subscription.
  const end: number | undefined = sub?.current_period_end ?? sub?.items?.data?.[0]?.current_period_end;
  return {
    id: sub.id,
    customerId: typeof sub.customer === "string" ? sub.customer : sub.customer?.id ?? null,
    status: sub.status,
    currentPeriodEnd: end ? new Date(end * 1000) : null,
    cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
  };
}

/**
 * The 14 day guarantee: refunds the subscription's paid invoices and ends it now.
 * Returns the amount refunded in cents (0 when nothing was paid, for example a 100% code).
 */
export async function refundAndCancelSubscription(subscriptionId: string, reason: string): Promise<{ refundedCents: number; sub: SubscriptionSnapshot }> {
  const s = getStripe();
  const invoices = await s.invoices.list({ subscription: subscriptionId, status: "paid", limit: 3 });
  let refundedCents = 0;
  for (const inv of invoices.data as any[]) {
    const pi = typeof inv.payment_intent === "string" ? inv.payment_intent : inv.payment_intent?.id;
    const charge = typeof inv.charge === "string" ? inv.charge : inv.charge?.id;
    if (!inv.amount_paid || (!pi && !charge)) continue;
    const refund = await s.refunds.create({
      ...(pi ? { payment_intent: pi } : { charge }),
      reason: "requested_by_customer",
      metadata: { why: "14 day guarantee", member_reason: reason.slice(0, 450) },
    });
    refundedCents += refund.amount ?? 0;
  }
  const sub = await s.subscriptions.cancel(subscriptionId, { cancellation_details: { comment: `14 day guarantee. ${reason}`.slice(0, 500) } as any });
  return { refundedCents, sub: snapshotSubscription(sub) };
}

export async function retrieveSubscription(subscriptionId: string): Promise<SubscriptionSnapshot> {
  return snapshotSubscription(await getStripe().subscriptions.retrieve(subscriptionId));
}

/** Cancels at the end of the paid month (true) or undoes that (false). */
export async function setCancelAtPeriodEnd(subscriptionId: string, cancel: boolean): Promise<SubscriptionSnapshot> {
  return snapshotSubscription(await getStripe().subscriptions.update(subscriptionId, { cancel_at_period_end: cancel }));
}
