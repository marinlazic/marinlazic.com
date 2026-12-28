import Stripe from "stripe";
import { PRODUCTS } from "./products";
import { APP_PLAN } from "../shared/appPlan";
import { BASIC_PLAN, basicPriceInCents, type BillingInterval } from "../shared/membership";
import { REWRITE } from "../shared/programCheck";
import { COACHING_PLAN, COACHING_RATES, type CoachingRate } from "../shared/coaching";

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
export async function createCoachingCheckout(params: { origin: string; customerEmail?: string; leadId?: number; rate?: CoachingRate }) {
  const s = getStripe();
  const rateId: CoachingRate = params.rate && params.rate in COACHING_RATES ? params.rate : "standard";
  const rate = COACHING_RATES[rateId];
  const meta = { product_id: COACHING_PLAN.productId, plan: COACHING_PLAN.id, rate: rateId, interval: "month", lead_id: params.leadId ? String(params.leadId) : "" };
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    ...(params.customerEmail ? { customer_email: params.customerEmail } : {}),
    line_items: [
      {
        price_data: {
          currency: COACHING_PLAN.currency,
          product_data: { name: rate.name, description: COACHING_PLAN.description },
          unit_amount: rate.priceInCents,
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
    cancel_url: `${params.origin}/coaching/start${rateId === "standard" ? "" : `?for=${rateId}`}`,
  });
  return { url: session.url, sessionId: session.id };
}

// ─── Subscriptions (Programs in the app) ────────────────

/** Starts the monthly subscription for Programs in the app (shared/appPlan.ts). */
export async function createAppCheckout(params: { origin: string; customerEmail?: string; leadId?: number }) {
  const s = getStripe();
  const meta = { product_id: APP_PLAN.productId, plan: APP_PLAN.id, interval: "month", lead_id: params.leadId ? String(params.leadId) : "" };
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    allow_promotion_codes: true,
    ...(params.customerEmail ? { customer_email: params.customerEmail } : {}),
    line_items: [
      {
        price_data: {
          currency: APP_PLAN.currency,
          product_data: { name: APP_PLAN.name, description: APP_PLAN.description },
          unit_amount: APP_PLAN.priceInCents,
          recurring: { interval: "month" },
        },
        quantity: 1,
      },
    ],
    subscription_data: { metadata: meta },
    metadata: meta,
    custom_text: { submit: { message: "Billed monthly. Cancel any time by replying to any of my emails. Next: a few short questions and your WhatsApp number. I message you to say hello." } },
    success_url: `${params.origin}/app/welcome?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${params.origin}/app/start`,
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

// ─── Program rewrite (/program-check) ───────────────────

/** One payment for the program rewrite. Comes back to the person's own report. */
export async function createRewriteCheckout(params: { reportUrl: string; checkId: number; email: string }) {
  const s = getStripe();
  const meta = { kind: REWRITE.productId, product_id: REWRITE.productId, check_id: String(params.checkId) };
  const session = await s.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: params.email,
    line_items: [
      {
        price_data: {
          currency: "aud",
          product_data: { name: REWRITE.name, description: REWRITE.description },
          unit_amount: REWRITE.priceInCents,
        },
        quantity: 1,
      },
    ],
    metadata: meta,
    payment_intent_data: { metadata: meta, description: REWRITE.name },
    custom_text: { submit: { message: `One payment. I already have your program. After you pay, you answer seven short questions. ${REWRITE.delivery}` } },
    success_url: `${params.reportUrl}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: params.reportUrl,
  });
  return { url: session.url, sessionId: session.id };
}

// ─── Gift vouchers (Christmas 2026) ─────────────────────

/** One payment for a gift. Everything the voucher needs rides along in the metadata. */
export async function createGiftCheckout(params: {
  origin: string;
  gift: string;
  programSlug?: string | null;
  title: string;
  description: string;
  amountCents: number;
  buyerEmail?: string;
  buyerName?: string;
  recipientName: string;
  recipientEmail: string;
  message?: string;
  sendChristmas: boolean;
}) {
  const s = getStripe();
  const meta: Record<string, string> = {
    kind: "gift",
    product_id: `gift-${params.gift}`,
    gift: params.gift,
    program_slug: params.programSlug ?? "",
    buyer_name: (params.buyerName ?? "").slice(0, 200),
    recipient_name: params.recipientName.slice(0, 120),
    recipient_email: params.recipientEmail.slice(0, 320),
    message: (params.message ?? "").slice(0, 300),
    send_christmas: params.sendChristmas ? "yes" : "no",
  };
  const session = await s.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    ...(params.buyerEmail ? { customer_email: params.buyerEmail } : {}),
    line_items: [
      {
        price_data: {
          currency: "aud",
          product_data: { name: `Gift: ${params.title}`, description: params.description },
          unit_amount: params.amountCents,
        },
        quantity: 1,
      },
    ],
    metadata: meta,
    payment_intent_data: { metadata: meta, description: `Gift voucher: ${params.title} for ${params.recipientName}` },
    custom_text: { submit: { message: "Your voucher arrives by email in minutes, ready to print. Valid for 3 years." } },
    success_url: `${params.origin}/gift/thanks?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${params.origin}/gift`,
  });
  return { url: session.url, sessionId: session.id };
}

/**
 * Activating a Basic or coaching gift: a subscription with a free trial for
 * the months that were paid for and no card asked for. If no card is added by
 * the end of the trial, Stripe cancels it, so the person is never charged by
 * surprise. The usual webhook paths then create the member or client.
 */
export async function createGiftRedeemCheckout(params: { origin: string; plan: "basic" | "coaching"; months: number; email: string; code: string }) {
  const s = getStripe();
  const isCoaching = params.plan === "coaching";
  const trialEnd = new Date();
  trialEnd.setMonth(trialEnd.getMonth() + params.months);
  const meta = isCoaching
    ? { product_id: COACHING_PLAN.productId, plan: COACHING_PLAN.id, interval: "month", gift_code: params.code }
    : { product_id: BASIC_PLAN.productId, plan: BASIC_PLAN.id, interval: "month", gift_code: params.code };
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    customer_email: params.email,
    payment_method_collection: "if_required",
    line_items: [
      {
        price_data: {
          currency: "aud",
          product_data: isCoaching
            ? { name: COACHING_PLAN.name, description: COACHING_PLAN.description }
            : { name: BASIC_PLAN.name, description: BASIC_PLAN.description },
          unit_amount: isCoaching ? COACHING_PLAN.priceInCents : BASIC_PLAN.priceInCents,
          recurring: { interval: "month" },
        },
        quantity: 1,
      },
    ],
    subscription_data: {
      metadata: meta,
      trial_end: Math.floor(trialEnd.getTime() / 1000),
      trial_settings: { end_behavior: { missing_payment_method: "cancel" } },
    },
    metadata: meta,
    custom_text: { submit: { message: `A gift. Free for ${params.months} months. No card needed, nothing is charged, and it ends by itself.` } },
    success_url: isCoaching ? `${params.origin}/coaching/welcome?session_id={CHECKOUT_SESSION_ID}` : `${params.origin}/members?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${params.origin}/redeem?code=${encodeURIComponent(params.code)}`,
  });
  return { url: session.url, sessionId: session.id };
}
