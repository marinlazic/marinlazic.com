import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, router } from "./_core/trpc";
import { ENV } from "./_core/env";
import { createGiftCheckout, retrieveCheckoutSession } from "./stripe";
import { GIFT_PROGRAMS, giftLine, giftPriceInCents, giftTitle, formatDateAu, type GiftId } from "../shared/gifts";
import { handleGiftCheckout, isGiftSession, lookupGift, redeemGift } from "./gifts";

const name = z.string().trim().min(1).max(120);

export const giftsRouter = router({
  /** Starts the one-off Stripe payment for a gift. */
  checkout: publicProcedure
    .input(
      z.object({
        gift: z.enum(["basic3", "basic12", "program", "coaching"]),
        programSlug: z.string().max(120).optional(),
        recipientName: name,
        recipientEmail: z.string().trim().email().max(320),
        buyerName: z.string().trim().max(120).optional(),
        buyerEmail: z.string().trim().email().max(320).optional(),
        message: z.string().trim().max(300).optional(),
        sendChristmas: z.boolean().default(false),
      }),
    )
    .mutation(async ({ input }) => {
      const gift = input.gift as GiftId;
      const slug = gift === "program" ? input.programSlug : undefined;
      if (gift === "program" && !GIFT_PROGRAMS.some(p => p.slug === slug)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Pick a program." });
      }
      const amountCents = giftPriceInCents(gift, slug);
      if (!amountCents) throw new TRPCError({ code: "BAD_REQUEST", message: "That gift is not available." });
      const result = await createGiftCheckout({
        origin: ENV.siteOrigin,
        gift,
        programSlug: slug,
        title: giftTitle(gift, slug),
        description: giftLine(gift, slug),
        amountCents,
        buyerEmail: input.buyerEmail,
        buyerName: input.buyerName,
        recipientName: input.recipientName,
        recipientEmail: input.recipientEmail,
        message: input.message,
        sendChristmas: input.sendChristmas,
      });
      return { url: result.url };
    }),

  /** Back from Stripe: saves the gift (if the webhook has not yet) and returns what the thank you page shows. */
  confirm: publicProcedure.input(z.object({ sessionId: z.string().min(10).max(255) })).mutation(async ({ input }) => {
    const session: any = await retrieveCheckoutSession(input.sessionId);
    if (!isGiftSession(session) || session.payment_status !== "paid") return { ok: false as const };
    const g = await handleGiftCheckout(session);
    if (!g) return { ok: false as const };
    return {
      ok: true as const,
      code: g.code,
      gift: g.gift as GiftId,
      programSlug: g.programSlug,
      title: giftTitle(g.gift as GiftId, g.programSlug),
      recipientName: g.recipientName,
      recipientEmail: g.recipientEmail,
      buyerName: g.buyerName,
      buyerEmail: g.buyerEmail,
      message: g.message,
      validUntil: formatDateAu(g.expiresAt),
      welcomeDate: formatDateAu(g.welcomeAt),
      sendChristmas: g.sendChristmas,
      pdfUrl: `/api/gifts/voucher.pdf?session_id=${encodeURIComponent(g.stripeSessionId)}`,
    };
  }),

  /** The redeem page checks a code before asking for an email. */
  lookup: publicProcedure.input(z.object({ code: z.string().trim().min(6).max(40) })).query(async ({ input }) => {
    return lookupGift(input.code);
  }),

  /** Activates a code. Basic and coaching go to a Stripe page with no card needed; a program alerts Marin. */
  redeem: publicProcedure
    .input(z.object({ code: z.string().trim().min(6).max(40), email: z.string().trim().email().max(320) }))
    .mutation(async ({ input }) => redeemGift({ code: input.code, email: input.email, origin: ENV.siteOrigin })),
});
