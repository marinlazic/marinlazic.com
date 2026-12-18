import type { Express, Request, Response } from "express";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, router } from "./_core/trpc";
import { APP_OPEN, APP_PLAN, appIntakeSchema, prefillFromAssessment } from "../shared/appPlan";
import { createAppCheckout, retrieveCheckoutSession } from "./stripe";
import { getLatestLeadByEmail, getLatestReportByEmail } from "./db";
import { ENV } from "./_core/env";
import {
  appSpotsOpen,
  getAppMemberByEmail,
  handleAppCheckout,
  isAppSession,
  markAppSetupDone,
  saveAppIntake,
  signAppToken,
  verifyAppToken,
} from "./appPlan";
import { statusGivesAccess } from "../shared/membership";

export const appPlanRouter = router({
  /** Starts the Stripe checkout for Programs in the app and returns its address. */
  checkout: publicProcedure
    .input(z.object({ email: z.string().email().max(320).optional() }).optional())
    .mutation(async ({ input }) => {
      if (!APP_OPEN) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "The app plan is not open yet." });
      if (!(await appSpotsOpen())) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "No spots left. Join the list on the pricing page and I will email you when one opens." });
      const lead = input?.email ? await getLatestLeadByEmail(input.email).catch(() => null) : null;
      const result = await createAppCheckout({ origin: ENV.siteOrigin, customerEmail: input?.email, leadId: lead?.id });
      return { url: result.url };
    }),

  /** Back from Stripe: checks the payment and returns the token for the program pick. */
  confirm: publicProcedure.input(z.object({ sessionId: z.string().min(10).max(255) })).mutation(async ({ input }) => {
    const session: any = await retrieveCheckoutSession(input.sessionId);
    const paid = session.mode === "subscription" && session.status === "complete" && session.payment_status !== "unpaid";
    const fresh = typeof session.created === "number" && Date.now() / 1000 - session.created < 24 * 3600;
    if (!paid || !fresh || !isAppSession(session)) return { ok: false as const };
    const member = await handleAppCheckout(session);
    if (!member) return { ok: false as const };
    return { ok: true as const, token: await signAppToken(member.email) };
  }),

  /** The member the link belongs to, and their saved answers if any. */
  intake: publicProcedure.input(z.object({ token: z.string().min(10).max(1000) })).query(async ({ input }) => {
    const email = await verifyAppToken(input.token);
    if (!email) return null;
    const member = await getAppMemberByEmail(email);
    if (!member) return null;
    // Already did the site assessment? Fill in what it told us, so they don't answer it twice.
    const report = member.intakeAt ? null : await getLatestReportByEmail(member.email).catch(() => null);
    return {
      email: member.email,
      name: member.name,
      active: statusGivesAccess(member.status),
      answered: Boolean(member.intakeAt),
      setUp: Boolean(member.setupAt),
      intake: member.intake,
      fromAssessment: report ? prefillFromAssessment(report.answers, report.name || member.name, report.createdAt) : null,
    };
  }),

  /** Saves the program pick. Can be sent again to update it. */
  saveIntake: publicProcedure.input(appIntakeSchema).mutation(async ({ input }) => {
    const email = await verifyAppToken(input.token);
    if (!email) throw new TRPCError({ code: "UNAUTHORIZED", message: "This link has expired. Reply to my welcome email and I will send a new one." });
    const { token: _token, ...intake } = input;
    const member = await saveAppIntake(email, intake);
    if (!member) throw new TRPCError({ code: "NOT_FOUND", message: "I could not find your plan. Reply to my welcome email and I will sort it out." });
    return { ok: true as const };
  }),

  /** Price and whether it can be bought, for the start page. */
  plan: publicProcedure.query(async () => ({
    priceInCents: APP_PLAN.priceInCents,
    currency: APP_PLAN.currency,
    open: APP_OPEN && (await appSpotsOpen()),
  })),
});

// ─── Marin's "invite sent" link ─────────────────────────
// The link in Marin's alert opens a page with one button. The GET only shows
// the page, so a mail scanner that opens links cannot press it.

function page(title: string, body: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="margin:0;background:#FAF9F5;color:#141413;font-family:Inter,Arial,sans-serif;">
<main style="max-width:520px;margin:64px auto;padding:0 24px;">
<p style="font-weight:700;font-size:18px;margin:0 0 32px 0;">Marin Lazic<span style="color:#FF5A36;">.</span></p>
${body}
</main></body></html>`;
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const BTN = "display:inline-block;background:#141413;color:#FAF9F5;border:0;border-radius:999px;padding:14px 26px;font-size:16px;font-weight:600;cursor:pointer;";

/** The Bridge invite link Marin pastes: a single https URL, nothing else. */
export function cleanBridgeLink(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const raw = v.trim().slice(0, 1000);
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && u.hostname.includes(".") ? u.toString() : null;
  } catch {
    return null;
  }
}

export function registerAppPlanRoutes(app: Express) {
  app.get("/app/setup-done", async (req: Request, res: Response) => {
    res.setHeader("X-Robots-Tag", "noindex");
    res.setHeader("Cache-Control", "no-store");
    const token = typeof req.query.t === "string" ? req.query.t.slice(0, 1000) : "";
    const email = await verifyAppToken(token, "app-setup");
    const member = email ? await getAppMemberByEmail(email).catch(() => null) : null;
    if (!member) {
      return res.status(404).send(page("Link not valid", `<h1 style="font-size:28px;">This link is not valid.</h1><p>It may have expired. The member is still in the database; check /admin.</p>`));
    }
    const intake = (member.intake ?? {}) as { name?: string; appEmail?: string };
    const who = esc(intake.name || member.name || member.email);
    if (member.setupAt) {
      return res.send(page("Already done", `<h1 style="font-size:28px;">Already done.</h1><p>${who} got the sign in steps on ${member.setupAt.toISOString().slice(0, 10)}.</p>`));
    }
    res.send(
      page(
        "Invite sent?",
        `<h1 style="font-size:28px;line-height:1.15;">Have you sent ${who} the Bridge invite?</h1>
<p style="line-height:1.6;">Add ${esc(intake.appEmail || member.email)} to your Bridge team and assign their program. Then paste the invite link from Bridge Athletic below and press the button. They get an email with that link as a button, plus the steps to sign in.</p>
<form method="post" action="/app/setup-done"><input type="hidden" name="t" value="${esc(token)}">
<label for="bridge" style="display:block;font-weight:600;margin:18px 0 6px;">Bridge invite link</label>
<input id="bridge" name="bridgeLink" type="url" required placeholder="https://..." pattern="https://.*" style="display:block;width:100%;max-width:520px;box-sizing:border-box;padding:12px 14px;border:1px solid #DDDBD0;border-radius:10px;font-size:15px;margin-bottom:18px;">
<button type="submit" style="${BTN}">Yes, invite sent</button></form>`,
      ),
    );
  });

  app.post("/app/setup-done", async (req: Request, res: Response) => {
    res.setHeader("X-Robots-Tag", "noindex");
    res.setHeader("Cache-Control", "no-store");
    const token = typeof req.body?.t === "string" ? req.body.t.slice(0, 1000) : "";
    const email = await verifyAppToken(token, "app-setup");
    if (!email) return res.status(400).send(page("Link not valid", `<h1 style="font-size:28px;">This link is not valid.</h1>`));
    const bridgeLink = cleanBridgeLink(req.body?.bridgeLink);
    if (!bridgeLink) {
      return res.status(400).send(page("Link missing", `<h1 style="font-size:28px;">Paste the Bridge invite link first.</h1><p>It must start with https://. Go back and try again.</p>`));
    }
    try {
      const { member, already } = await markAppSetupDone(email, bridgeLink);
      if (!member) return res.status(404).send(page("Not found", `<h1 style="font-size:28px;">I could not find that member.</h1>`));
      res.send(page("Done", `<h1 style="font-size:28px;">${already ? "Already done." : "Done."}</h1><p>${already ? "They already had the sign in steps." : `${esc(member.email)} has the sign in steps by email.`}</p>`));
    } catch (e) {
      console.warn("[App plan] Setup done failed:", e);
      res.status(500).send(page("Error", `<h1 style="font-size:28px;">Something went wrong.</h1><p>Try the link again in a minute.</p>`));
    }
  });
}
