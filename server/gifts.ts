// Gift vouchers: saving a paid gift, the voucher PDF, activation and the
// daily emails. The flow is described in shared/gifts.ts.
import { randomBytes } from "node:crypto";
import type { Express, Request, Response } from "express";
import { and, eq, isNull, lte } from "drizzle-orm";
import { giftVouchers, type GiftVoucher } from "../drizzle/schema";
import { getDb } from "./db";
import { ENV } from "./_core/env";
import { notifyOwner } from "./_core/notification";
import { isTestEmail } from "../shared/testData";
import {
  GIFT_PROGRAMS,
  GIFT_REMINDER_DAYS,
  formatDateAu,
  giftById,
  giftExpiry,
  giftTitle,
  giftWelcomeAt,
  isChristmasInSydney,
  makeGiftCode,
  normaliseGiftCode,
  type GiftId,
} from "../shared/gifts";
import { renderVoucherPdf, redeemUrl } from "./giftPdf";
import { formatAmount } from "./products";
import { createGiftRedeemCheckout, retrieveCheckoutSession } from "./stripe";
import {
  sendGiftChristmasEmail,
  sendGiftProgramRedeemedEmail,
  sendGiftReminderEmail,
  sendGiftThankYouEmail,
  sendGiftWelcomeEmail,
} from "./email";
import { normaliseEmail } from "./members";

export function isGiftSession(session: any): boolean {
  return session?.metadata?.kind === "gift";
}

// ─── Database ───────────────────────────────────────────

export async function getGiftBySession(sessionId: string): Promise<GiftVoucher | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(giftVouchers).where(eq(giftVouchers.stripeSessionId, sessionId)).limit(1);
  return rows[0] ?? null;
}

export async function getGiftByCode(code: string): Promise<GiftVoucher | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(giftVouchers).where(eq(giftVouchers.code, normaliseGiftCode(code))).limit(1);
  return rows[0] ?? null;
}

async function updateGift(id: number, values: Partial<GiftVoucher>) {
  const db = await getDb();
  if (!db) return;
  await db.update(giftVouchers).set(values).where(eq(giftVouchers.id, id));
}

function voucherFor(g: GiftVoucher) {
  return {
    code: g.code,
    gift: g.gift as GiftId,
    programSlug: g.programSlug,
    recipientName: g.recipientName,
    buyerName: g.buyerName,
    message: g.message,
    expiresAt: g.expiresAt,
    origin: ENV.siteOrigin,
  };
}

function emailBase(g: GiftVoucher) {
  return {
    code: g.code,
    giftTitle: giftTitle(g.gift as GiftId, g.programSlug),
    recipientName: g.recipientName,
    buyerName: g.buyerName,
    message: g.message,
    validUntil: formatDateAu(g.expiresAt),
  };
}

/** The link in the buyer's email that downloads the voucher again. The session id is the key. */
export function voucherDownloadUrl(g: GiftVoucher) {
  return `${ENV.siteOrigin}/api/gifts/voucher.pdf?session_id=${encodeURIComponent(g.stripeSessionId)}`;
}

async function voucherPdfOrNull(g: GiftVoucher): Promise<Buffer | null> {
  try {
    return await renderVoucherPdf(voucherFor(g));
  } catch (e) {
    console.warn("[Gifts] Voucher PDF failed, sending the download link instead:", e);
    return null;
  }
}

// ─── After payment ──────────────────────────────────────

/**
 * Saves the gift and emails the buyer. Called by the webhook and by
 * /gift/thanks. Safe to call twice: one row per checkout, one email.
 */
export async function handleGiftCheckout(session: any): Promise<GiftVoucher | null> {
  const db = await getDb();
  if (!db) return null;
  if (session.payment_status !== "paid") return null;
  const m = session.metadata ?? {};
  const gift = giftById(m.gift);
  if (!gift) {
    console.warn("[Gifts] Checkout with an unknown gift", session.id, m.gift);
    return null;
  }

  let row = await getGiftBySession(session.id);
  if (!row) {
    const now = new Date();
    const values = {
      gift: gift.id,
      programSlug: m.program_slug || null,
      amountCents: session.amount_total ?? 0,
      currency: session.currency || "aud",
      buyerEmail: normaliseEmail(session.customer_details?.email || session.customer_email || ""),
      buyerName: (m.buyer_name || session.customer_details?.name || "").slice(0, 200) || null,
      recipientName: (m.recipient_name || "you").slice(0, 120),
      recipientEmail: normaliseEmail(m.recipient_email || ""),
      message: (m.message || "").slice(0, 300) || null,
      sendChristmas: m.send_christmas === "yes",
      stripeSessionId: session.id,
      stripePaymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
      expiresAt: giftExpiry(now),
      welcomeAt: giftWelcomeAt(now),
    };
    // A new code until one is free. Clashes are very unlikely (31^8 codes).
    for (let i = 0; i < 5 && !row; i++) {
      const inserted = await db
        .insert(giftVouchers)
        .values({ ...values, code: makeGiftCode(n => randomBytes(n)) })
        .onConflictDoNothing()
        .returning();
      row = inserted[0] ?? (await getGiftBySession(session.id));
    }
  }
  if (!row || row.buyerEmailedAt) return row;

  // Claim the email first so two calls at once do not both send it.
  const claimed = await db
    .update(giftVouchers)
    .set({ buyerEmailedAt: new Date() })
    .where(and(eq(giftVouchers.id, row.id), isNull(giftVouchers.buyerEmailedAt)))
    .returning();
  if (!claimed.length) return row;
  row = claimed[0];

  const amountFormatted = formatAmount(row.amountCents, row.currency);
  const pdf = await voucherPdfOrNull(row);
  const sent = await sendGiftThankYouEmail({
    ...emailBase(row),
    buyerEmail: row.buyerEmail,
    amountFormatted,
    welcomeDate: formatDateAu(row.welcomeAt),
    christmasCopy: row.sendChristmas,
    pdf,
    voucherUrl: voucherDownloadUrl(row),
  });
  if (!sent) await updateGift(row.id, { buyerEmailedAt: null });

  if (!isTestEmail(row.buyerEmail)) {
    notifyOwner({
      title: `Gift voucher sold: ${giftTitle(row.gift as GiftId, row.programSlug)}, ${amountFormatted}`,
      content: `From: ${row.buyerName || "N/A"} (${row.buyerEmail})\nFor: ${row.recipientName} (${row.recipientEmail})\nGift: ${giftTitle(row.gift as GiftId, row.programSlug)}\nCode: ${row.code}\nPaid: ${amountFormatted}\nChristmas Day email: ${row.sendChristmas ? "yes" : "no"}\nWelcome email to them: ${formatDateAu(row.welcomeAt)}\nNote: ${row.message || "none"}`,
    }).catch(e => console.warn("[Gifts] Owner alert failed:", e));
  }
  return row;
}

// ─── Activating ─────────────────────────────────────────

export type RedeemResult =
  | { ok: true; next: "checkout"; url: string }
  | { ok: true; next: "program"; programName: string }
  | { ok: false; reason: string };

/** Checks a code without changing anything, for the redeem page. */
export async function lookupGift(code: string) {
  const g = await getGiftByCode(code);
  if (!g) return null;
  return {
    code: g.code,
    gift: g.gift as GiftId,
    title: giftTitle(g.gift as GiftId, g.programSlug),
    recipientName: g.recipientName,
    buyerName: g.buyerName,
    validUntil: formatDateAu(g.expiresAt),
    expired: g.expiresAt.getTime() < Date.now(),
    redeemed: g.status === "redeemed",
    refunded: g.status === "refunded",
  };
}

export async function redeemGift(params: { code: string; email: string; origin: string }): Promise<RedeemResult> {
  const g = await getGiftByCode(params.code);
  if (!g) return { ok: false, reason: "I can't find that code. Check it against the voucher and try again." };
  if (g.status === "redeemed") return { ok: false, reason: "This code has already been activated. Reply to any of my emails if that wasn't you." };
  if (g.status === "refunded") return { ok: false, reason: "This gift was refunded, so the code no longer works." };
  if (g.expiresAt.getTime() < Date.now()) return { ok: false, reason: `This code ran out on ${formatDateAu(g.expiresAt)}.` };
  const email = normaliseEmail(params.email);
  const gift = giftById(g.gift);
  if (!gift) return { ok: false, reason: "Something is wrong with this code. Reply to any of my emails and I will sort it out." };

  if (gift.id === "program") {
    const program = GIFT_PROGRAMS.find(p => p.slug === g.programSlug);
    await markGiftRedeemed(g.code, email);
    const name = program?.name ?? "your program";
    await sendGiftProgramRedeemedEmail({ email, name: g.recipientName, programName: name });
    if (!isTestEmail(email)) {
      await notifyOwner({
        title: `Gift activated: send ${name} to ${g.recipientName}`,
        content: `${g.recipientName} activated their gift program. Send them the Bridge link within one business day.\n\nEmail: ${email}\nProgram: ${name}\nBridge product: ${program?.buyUrl ?? "N/A"}\nCode: ${g.code}\nGiven by: ${g.buyerName || "N/A"} (${g.buyerEmail})`,
      }).catch(e => console.warn("[Gifts] Owner alert failed:", e));
    }
    return { ok: true, next: "program", programName: name };
  }

  const { url } = await createGiftRedeemCheckout({
    origin: params.origin,
    plan: gift.id === "coaching" ? "coaching" : "basic",
    months: gift.months,
    email,
    code: g.code,
  });
  if (!url) return { ok: false, reason: "Stripe did not answer. Try again in a minute." };
  return { ok: true, next: "checkout", url };
}

export async function markGiftRedeemed(code: string, email: string) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(giftVouchers)
    .set({ status: "redeemed", redeemedAt: new Date(), redeemedEmail: normaliseEmail(email) })
    .where(and(eq(giftVouchers.code, normaliseGiftCode(code)), eq(giftVouchers.status, "paid")));
}

/** After a Basic or coaching activation checkout: marks the code used. */
export async function markGiftRedeemedFromSession(session: any) {
  const code = session?.metadata?.gift_code;
  if (!code) return;
  const email = session.customer_details?.email || session.customer_email || "";
  await markGiftRedeemed(code, email);
  const g = await getGiftByCode(code);
  if (g && !isTestEmail(email)) {
    notifyOwner({
      title: `Gift activated: ${giftTitle(g.gift as GiftId, g.programSlug)} for ${g.recipientName}`,
      content: `Email: ${email}\nCode: ${g.code}\nGiven by: ${g.buyerName || "N/A"} (${g.buyerEmail})`,
    }).catch(() => {});
  }
}

// ─── Daily emails ───────────────────────────────────────

/** Runs from the daily job (9am Sydney). Christmas copies, welcomes, one reminder. */
export async function runGiftEmails(now = new Date()): Promise<{ christmas: number; welcome: number; reminder: number }> {
  const out = { christmas: 0, welcome: 0, reminder: 0 };
  const db = await getDb();
  if (!db) return out;

  if (isChristmasInSydney(now)) {
    const rows = await db
      .select()
      .from(giftVouchers)
      .where(and(eq(giftVouchers.sendChristmas, true), isNull(giftVouchers.christmasSentAt), eq(giftVouchers.status, "paid")));
    for (const g of rows) {
      const ok = await sendGiftChristmasEmail({ ...emailBase(g), recipientEmail: g.recipientEmail, pdf: await voucherPdfOrNull(g), redeemUrl: redeemUrl(ENV.siteOrigin, g.code) });
      if (ok) {
        await updateGift(g.id, { christmasSentAt: new Date() });
        out.christmas++;
      }
    }
  }

  const due = await db
    .select()
    .from(giftVouchers)
    .where(and(isNull(giftVouchers.welcomeSentAt), eq(giftVouchers.status, "paid"), lte(giftVouchers.welcomeAt, now)));
  for (const g of due) {
    const ok = await sendGiftWelcomeEmail({ ...emailBase(g), recipientEmail: g.recipientEmail, redeemUrl: redeemUrl(ENV.siteOrigin, g.code) });
    if (ok) {
      await updateGift(g.id, { welcomeSentAt: new Date() });
      out.welcome++;
    }
  }

  const remindBefore = new Date(now.getTime() - GIFT_REMINDER_DAYS * 24 * 3600 * 1000);
  const stale = await db
    .select()
    .from(giftVouchers)
    .where(and(isNull(giftVouchers.reminderSentAt), eq(giftVouchers.status, "paid"), lte(giftVouchers.welcomeSentAt, remindBefore)));
  for (const g of stale) {
    const ok = await sendGiftReminderEmail({ ...emailBase(g), recipientEmail: g.recipientEmail, redeemUrl: redeemUrl(ENV.siteOrigin, g.code) });
    if (ok) {
      await updateGift(g.id, { reminderSentAt: new Date() });
      out.reminder++;
    }
  }
  return out;
}

// ─── Routes ─────────────────────────────────────────────

/** GET /api/gifts/voucher.pdf?session_id=... The buyer's own checkout id is the key. */
export function registerGiftRoutes(app: Express) {
  app.get("/api/gifts/voucher.pdf", async (req: Request, res: Response) => {
    const sessionId = String(req.query.session_id ?? "");
    if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return res.status(400).send("Missing checkout id");
    let g = await getGiftBySession(sessionId);
    if (!g) {
      // The webhook may not have arrived yet. Save it from Stripe now.
      try {
        g = await handleGiftCheckout(await retrieveCheckoutSession(sessionId));
      } catch {
        g = null;
      }
    }
    if (!g) return res.status(404).send("Voucher not found");
    try {
      const pdf = await renderVoucherPdf(voucherFor(g));
      const first = g.recipientName.trim().split(/\s+/)[0] || "you";
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="Gift voucher for ${first.replace(/[^A-Za-z0-9 ]/g, "")}.pdf"`);
      res.setHeader("Cache-Control", "private, no-store");
      res.send(pdf);
    } catch (e) {
      console.error("[Gifts] Voucher PDF failed:", e);
      res.status(500).send("Could not make the PDF. Try again in a minute.");
    }
  });
}
