import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, router } from "./_core/trpc";
import { BASIC_OPEN, BASIC_PLAN, guaranteeEndsAt, statusGivesAccess } from "../shared/membership";
import { createBasicSubscriptionCheckout, refundAndCancelSubscription, retrieveCheckoutSession, setCancelAtPeriodEnd } from "./stripe";
import { notifyOwner } from "./_core/notification";
import { setMemberCancelInfo } from "./members";
import { isTestEmail } from "../shared/testData";
import { formatAmount } from "./products";
import { getLatestLeadByEmail } from "./db";
import { ENV } from "./_core/env";
import {
  clearMemberCookie,
  handleSubscriptionCheckout,
  memberFromRequest,
  requestLoginLink,
  saveMember,
  setMemberCookie,
} from "./members";
import { programSummaryForMember, saveGoalsAndBuild } from "./memberPrograms";
import { finishSession, logsForProgram, saveSet } from "./memberLogs";
import { alertOnSession } from "./memberCoach";
import { goalsSchema } from "../shared/basicProgram";
import { markGiftRedeemedFromSession } from "./gifts";

function publicMember(m: { email: string; name: string | null; status: string; currentPeriodEnd: Date | null; cancelAtPeriodEnd: boolean; createdAt: Date; refundedAt: Date | null }) {
  return {
    guaranteeEndsAt: guaranteeEndsAt(m),
    refunded: Boolean(m.refundedAt),
    email: m.email,
    name: m.name,
    status: m.status,
    access: statusGivesAccess(m.status),
    currentPeriodEnd: m.currentPeriodEnd,
    cancelAtPeriodEnd: m.cancelAtPeriodEnd,
  };
}

async function activeMember(req: Parameters<typeof memberFromRequest>[0]) {
  const member = await memberFromRequest(req);
  if (!member) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in first." });
  if (!statusGivesAccess(member.status)) throw new TRPCError({ code: "FORBIDDEN", message: "Your subscription is not active." });
  return member;
}

export const membersRouter = router({
  /** Whether the Basic plan can be bought, and its prices. */
  plan: publicProcedure.query(({ ctx }) => ({
    open: BASIC_OPEN,
    // A signed in admin can buy before it opens, for the test purchase.
    canBuy: BASIC_OPEN || ctx.user?.role === "admin",
    priceInCents: BASIC_PLAN.priceInCents,
    yearlyPriceInCents: BASIC_PLAN.yearlyPriceInCents,
    currency: BASIC_PLAN.currency,
  })),

  /** Starts the Stripe checkout and returns its address. */
  checkout: publicProcedure
    .input(z.object({ interval: z.enum(["month", "year"]).default("month"), email: z.string().email().max(320).optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      if (!BASIC_OPEN && ctx.user?.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "This subscription is not open yet." });
      }
      const lead = input?.email ? await getLatestLeadByEmail(input.email).catch(() => null) : null;
      const result = await createBasicSubscriptionCheckout({
        origin: ENV.siteOrigin,
        interval: input?.interval ?? "month",
        customerEmail: input?.email,
        leadId: lead?.id,
      });
      return { url: result.url };
    }),

  /** Back from Stripe: checks the payment, creates the member and signs them in. */
  confirm: publicProcedure.input(z.object({ sessionId: z.string().min(10).max(255) })).mutation(async ({ ctx, input }) => {
    const session: any = await retrieveCheckoutSession(input.sessionId);
    const paid = session.mode === "subscription" && session.status === "complete" && session.payment_status !== "unpaid";
    // The address Stripe sends the buyer back to only signs in for a day.
    const fresh = typeof session.created === "number" && Date.now() / 1000 - session.created < 24 * 3600;
    if (!paid || !fresh) return { ok: false as const };
    const member = await handleSubscriptionCheckout(session);
    if (!member) return { ok: false as const };
    await markGiftRedeemedFromSession(session).catch(() => {});
    await setMemberCookie(ctx.req, ctx.res, member.email);
    return { ok: true as const };
  }),

  /** The signed in member and the library. Null when not signed in. */
  me: publicProcedure.query(async ({ ctx }) => {
    const member = await memberFromRequest(ctx.req);
    if (!member) return null;
    const info = publicMember(member);
    return { ...info, programs: info.access ? await programSummaryForMember(member.id) : null };
  }),

  /** The tracker: every set and session the member logged for one program. */
  logs: publicProcedure.input(z.object({ programId: z.number().int() })).query(async ({ ctx, input }) => {
    const member = await activeMember(ctx.req);
    return logsForProgram(member, input.programId);
  }),

  /** The tracker: tick or untick one set. */
  logSet: publicProcedure
    .input(
      z.object({
        programId: z.number().int(),
        week: z.number().int().min(1).max(4),
        day: z.number().int().min(0).max(6),
        code: z.string().regex(/^[A-Z][0-9]$/),
        setIndex: z.number().int().min(0).max(19),
        kg: z.number().min(0).max(600).nullable(),
        reps: z.number().int().min(0).max(200).nullable(),
        doneOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        done: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const member = await activeMember(ctx.req);
      if (!(await saveSet(member, input))) throw new TRPCError({ code: "NOT_FOUND", message: "Program not found." });
      return { ok: true as const };
    }),

  /** The tracker: finish a session with sleep, energy and soreness. */
  finishSession: publicProcedure
    .input(
      z.object({
        programId: z.number().int(),
        week: z.number().int().min(1).max(4),
        day: z.number().int().min(0).max(6),
        sleep: z.number().int().min(1).max(5).optional(),
        energy: z.number().int().min(1).max(5).optional(),
        soreness: z.number().int().min(1).max(5).optional(),
        note: z.string().trim().max(300).optional(),
        finishedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const member = await activeMember(ctx.req);
      if (!(await finishSession(member, input))) throw new TRPCError({ code: "NOT_FOUND", message: "Program not found." });
      await alertOnSession(member, input);
      return { ok: true as const };
    }),

  /** The goals form: builds the member's program and emails it. */
  saveGoals: publicProcedure.input(goalsSchema).mutation(async ({ ctx, input }) => {
    const member = await memberFromRequest(ctx.req);
    if (!member) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in first." });
    if (!statusGivesAccess(member.status)) throw new TRPCError({ code: "FORBIDDEN", message: "Your subscription is not active." });
    await saveGoalsAndBuild(member, input);
    return programSummaryForMember(member.id);
  }),

  /** Emails a sign in link. Always answers the same, so it never reveals who is a member. */
  requestLink: publicProcedure.input(z.object({ email: z.string().email().max(320) })).mutation(async ({ ctx, input }) => {
    const ip = ctx.req.ip || ctx.req.headers["x-forwarded-for"]?.toString() || "unknown";
    await requestLoginLink(input.email, ip).catch(e => console.warn("[Members] Login link failed:", e));
    return { ok: true as const };
  }),

  /** Stops the subscription at the end of the paid month, or undoes that. */
  setCancel: publicProcedure.input(z.object({ cancel: z.boolean(), reason: z.string().trim().max(500).optional() })).mutation(async ({ ctx, input }) => {
    const member = await memberFromRequest(ctx.req);
    if (!member || !member.stripeSubscriptionId) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in first." });
    const sub = await setCancelAtPeriodEnd(member.stripeSubscriptionId, input.cancel);
    let saved = await saveMember({ email: member.email, name: member.name, sub });
    if (input.cancel) {
      await setMemberCancelInfo(member.id, { reason: input.reason || null });
      if (!isTestEmail(member.email)) {
        notifyOwner({
          title: `Basic cancelled: ${member.name || member.email}`,
          content: `Email: ${member.email}\nAccess until: ${sub.currentPeriodEnd?.toISOString().slice(0, 10) ?? "-"}\nWhy: ${input.reason || "(no reason given)"}`,
        }).catch(() => {});
      }
    }
    return saved.member ? publicMember(saved.member) : null;
  }),

  /** The 14 day guarantee: refunds the first payment and ends the subscription now. */
  refund: publicProcedure.input(z.object({ reason: z.string().trim().max(500).optional() })).mutation(async ({ ctx, input }) => {
    const member = await memberFromRequest(ctx.req);
    if (!member || !member.stripeSubscriptionId) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in first." });
    if (!guaranteeEndsAt(member)) throw new TRPCError({ code: "FORBIDDEN", message: "The 14 day guarantee has ended for this subscription." });
    const { refundedCents, sub } = await refundAndCancelSubscription(member.stripeSubscriptionId, input.reason || "");
    await saveMember({ email: member.email, name: member.name, sub });
    await setMemberCancelInfo(member.id, { reason: input.reason || null, refunded: true });
    const amount = formatAmount(refundedCents, BASIC_PLAN.currency);
    if (!isTestEmail(member.email)) {
      notifyOwner({
        title: `Basic refunded (14 day guarantee): ${member.name || member.email}, ${amount}`,
        content: `Email: ${member.email}\nRefunded: ${amount}\nWhy: ${input.reason || "(no reason given)"}`,
      }).catch(() => {});
    }
    return { ok: true as const, refundedCents };
  }),

  signOut: publicProcedure.mutation(({ ctx }) => {
    clearMemberCookie(ctx.req, ctx.res);
    return { ok: true as const };
  }),
});
