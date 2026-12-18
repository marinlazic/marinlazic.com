import { z } from "zod";
import { markGiftRedeemedFromSession } from "./gifts";
import { TRPCError } from "@trpc/server";
import { publicProcedure, router } from "./_core/trpc";
import { COACHING_PLAN, COACHING_RATE_IDS, intakeSchema } from "../shared/coaching";
import { createCoachingCheckout, retrieveCheckoutSession } from "./stripe";
import { getLatestLeadByEmail } from "./db";
import { ENV } from "./_core/env";
import { getAssessmentAnswers, getCoachingClientByEmail, handleCoachingCheckout, isCoachingSession, saveIntake, signIntakeToken, verifyIntakeToken } from "./coaching";
import { statusGivesAccess } from "../shared/membership";
import { prefillFromAssessment } from "../shared/coachingPrefill";

export const coachingRouter = router({
  /** Starts the Stripe checkout for 1:1 online coaching and returns its address. */
  checkout: publicProcedure
    .input(z.object({ email: z.string().email().max(320).optional(), rate: z.enum(COACHING_RATE_IDS).optional() }).optional())
    .mutation(async ({ input }) => {
      const lead = input?.email ? await getLatestLeadByEmail(input.email).catch(() => null) : null;
      const result = await createCoachingCheckout({ origin: ENV.siteOrigin, customerEmail: input?.email, leadId: lead?.id, rate: input?.rate });
      return { url: result.url };
    }),

  /** Back from Stripe: checks the payment and returns the token for the start questions. */
  confirm: publicProcedure.input(z.object({ sessionId: z.string().min(10).max(255) })).mutation(async ({ input }) => {
    const session: any = await retrieveCheckoutSession(input.sessionId);
    const paid = session.mode === "subscription" && session.status === "complete" && session.payment_status !== "unpaid";
    const fresh = typeof session.created === "number" && Date.now() / 1000 - session.created < 24 * 3600;
    if (!paid || !fresh || !isCoachingSession(session)) return { ok: false as const };
    const client = await handleCoachingCheckout(session);
    if (!client) return { ok: false as const };
    await markGiftRedeemedFromSession(session).catch(() => {});
    return { ok: true as const, token: await signIntakeToken(client.email) };
  }),

  /** The client the link belongs to, and their saved answers if any. */
  intake: publicProcedure.input(z.object({ token: z.string().min(10).max(1000) })).query(async ({ input }) => {
    const email = await verifyIntakeToken(input.token);
    if (!email) return null;
    const client = await getCoachingClientByEmail(email);
    if (!client) return null;
    // First visit only: what their assessment already told us.
    const prefill = client.intake ? null : prefillFromAssessment(await getAssessmentAnswers(client.email).catch(() => null));
    return {
      email: client.email,
      name: client.name,
      active: statusGivesAccess(client.status),
      answered: Boolean(client.intakeAt),
      intake: client.intake,
      prefill,
    };
  }),

  /** Saves the start questions. Can be sent again to update them. */
  saveIntake: publicProcedure.input(intakeSchema).mutation(async ({ input }) => {
    const email = await verifyIntakeToken(input.token);
    if (!email) throw new TRPCError({ code: "UNAUTHORIZED", message: "This link has expired. Reply to my welcome email and I will send a new one." });
    const { token: _token, ...intake } = input;
    const client = await saveIntake(email, intake);
    if (!client) throw new TRPCError({ code: "NOT_FOUND", message: "I could not find your coaching. Reply to my welcome email and I will sort it out." });
    return { ok: true as const };
  }),

  /** The price, for the start page. */
  plan: publicProcedure.query(() => ({
    priceInCents: COACHING_PLAN.priceInCents,
    currency: COACHING_PLAN.currency,
    minMonths: COACHING_PLAN.minMonths,
  })),
});
