/**
 * /program-check: leave an email, send a program, get a report on five things.
 *   audits  whether Marin is still auditing the first 10 himself
 *   start   saves the email as a lead and gives the browser a token
 *   read    turns the text or file into exercises for the person to check
 *   report  marks it, saves it, emails it and starts the follow up in Kit
 *   want    "Write it for me": tells Marin, then opens the A$249 Stripe checkout
 *   paid    back from Stripe: records the payment if the webhook has not yet
 *   answers the buyer's answers to the questions Marin needs
 *   get     the saved report page
 */
import { TRPCError } from "@trpc/server";
import { and, asc, eq, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod/v4";
import { leadNotes, programChecks } from "../drizzle/schema";
import { GOALS, HARDER, AUDITS, REWRITE, REWRITE_QUESTIONS, buildReport, checkCount, cleanText, deliveryDay, normalizeProgram, readableProgram, type Goal, type Harder, type Program, type Report } from "../shared/programCheck";
import { isRealPersonEmail, isTestEmail } from "../shared/testData";
import { ENV } from "./_core/env";
import { DEFAULT_OWNER, notifyOwner } from "./_core/notification";
import { publicProcedure, router } from "./_core/trpc";
import { createLead, getDb, trackEvent } from "./db";
import { sendProgramReportEmail } from "./email";
import { kitOnProgramCheckStart, kitOnProgramReport, kitOnProgramRewrite } from "./kit";
import { readProgram } from "./programRead";
import { handleRewriteCheckout, isRewriteSession, programReportUrl, summaryOf } from "./programRewrite";
import { createRewriteCheckout, retrieveCheckoutSession } from "./stripe";

const TTL_DAYS = 90;
const MAX_READS = 8;
/** Vercel stops a request at 4.5 MB, and base64 adds a third. */
const MAX_FILE_BASE64 = 4_200_000;
const token = z.string().min(20).max(64);

// Phones on one mobile network can share an address, so this is looser than
// the limit on the other forms. The per person limit is MAX_READS.
const starts = new Map<string, { count: number; resetAt: number }>();
function allowStart(key: string) {
  const now = Date.now();
  const e = starts.get(key);
  if (!e || now > e.resetAt) {
    if (starts.size > 5000) starts.clear();
    starts.set(key, { count: 1, resetAt: now + 3_600_000 });
    return true;
  }
  return ++e.count <= 30;
}

async function db() {
  const d = await getDb();
  if (!d) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
  return d;
}

async function find(t: string) {
  const [row] = await (await db()).select().from(programChecks).where(eq(programChecks.token, t)).limit(1);
  return row && row.expiresAt.getTime() > Date.now() ? row : null;
}

async function mustFind(t: string) {
  const row = await find(t);
  if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Please start again." });
  return row;
}

let busyAlertAt = 0;

/** Everyone sent a report, in order and once each. Test runs and Marin's own are left out. */
async function peopleChecked(): Promise<string[]> {
  const rows = await (await db()).select({ email: programChecks.email }).from(programChecks).where(isNotNull(programChecks.emailedAt)).orderBy(asc(programChecks.emailedAt), asc(programChecks.id));
  return Array.from(new Set(rows.map(r => r.email).filter(e => isRealPersonEmail(e, ENV.ownerEmail || DEFAULT_OWNER))));
}

export const programCheckRouter = router({
  audits: publicProcedure.query(async () => ({ open: (await peopleChecked()).length < AUDITS })),

  start: publicProcedure
    .input(
      z.object({
        email: z.string().trim().toLowerCase().email().max(320),
        firstName: z.string().max(100).optional(),
        sessionId: z.string().max(100).optional(),
        landingPath: z.string().max(512).optional(),
        referrer: z.string().max(2048).optional(),
        utmSource: z.string().max(200).optional(),
        utmMedium: z.string().max(200).optional(),
        utmCampaign: z.string().max(200).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!allowStart(ctx.req.ip || "unknown")) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Too many tries. Please come back in an hour." });
      const name = cleanText(input.firstName, 40) || null;
      const leadId = await createLead({ email: input.email, name, source: "program-check", message: "Left their email on the program check. No program sent yet." });
      const t = randomBytes(24).toString("base64url");
      await (await db()).insert(programChecks).values({
        token: t, email: input.email, name, leadId: leadId ?? null,
        utmSource: input.utmSource ?? null, utmMedium: input.utmMedium ?? null, utmCampaign: input.utmCampaign ?? null,
        expiresAt: new Date(Date.now() + TTL_DAYS * 86_400_000),
      });
      kitOnProgramCheckStart(input.email, name ?? undefined);
      if (!isTestEmail(input.email))
        await trackEvent({
          eventType: "program_check_signup",
          eventData: JSON.stringify({ landingPath: input.landingPath ?? null, referrer: input.referrer ?? "", utm_source: input.utmSource ?? null, utm_medium: input.utmMedium ?? null, utm_campaign: input.utmCampaign ?? null, path: "/program-check" }),
          sessionId: input.sessionId,
          userAgent: ctx.req.headers["user-agent"]?.toString(),
          referrer: input.referrer ?? "",
        }).catch(e => console.warn("[ProgramCheck] Could not record the signup:", e));
      return { token: t };
    }),

  read: publicProcedure
    .input(
      z.object({
        token,
        source: z.union([
          z.object({ text: z.string().trim().min(3).max(60_000) }),
          z.object({ mime: z.enum(["application/pdf", "image/jpeg", "image/png", "image/webp"]), data: z.string().min(100).max(MAX_FILE_BASE64).regex(/^[A-Za-z0-9+/]+=*$/) }),
        ]),
      })
    )
    .mutation(async ({ input }) => {
      const row = await mustFind(input.token);
      // Counted in the database in one step, so parallel requests cannot slip past.
      const counted = await (await db())
        .update(programChecks)
        .set({ reads: sql`${programChecks.reads} + 1` })
        .where(and(eq(programChecks.id, row.id), lt(programChecks.reads, MAX_READS)))
        .returning({ id: programChecks.id });
      if (!counted.length) return { ok: false as const, reason: "limit" as const };
      const result = await readProgram(input.source);
      if (!result.ok && result.reason === "busy" && !isTestEmail(row.email) && Date.now() - busyAlertAt > 3_600_000) {
        busyAlertAt = Date.now();
        notifyOwner({
          title: "Program check could not read a file",
          content: `Gemini did not answer when ${row.name || row.email} sent a photo or PDF, so they were asked to paste the program as text. If this keeps happening, check the quota and billing on the Gemini key.`,
        }).catch(() => undefined);
      }
      return result;
    }),

  report: publicProcedure
    .input(
      z.object({
        token,
        goal: z.enum(Object.keys(GOALS) as [Goal, ...Goal[]]),
        harder: z.enum(Object.keys(HARDER) as [Harder, ...Harder[]]),
        // Checked by normalizeProgram, which caps every size and cleans every name.
        program: z.object({ weeks: z.number(), rule: z.string().max(500), days: z.array(z.unknown()).max(14) }),
      })
    )
    .mutation(async ({ input }) => {
      const row = await mustFind(input.token);
      const program = keepChoices(normalizeProgram(input.program), input.program);
      if (!readableProgram(program)) throw new TRPCError({ code: "BAD_REQUEST", message: "I need at least two exercises I can recognise." });
      const answers = { goal: input.goal, harder: input.harder };
      const report = buildReport(program, answers);
      const d = await db();
      await d.update(programChecks).set({ answers, program, report, reportedAt: new Date() }).where(eq(programChecks.id, row.id));

      // Only the first report is emailed and sent on. Doing it again updates the page.
      const [first] = await d.update(programChecks).set({ emailedAt: new Date() }).where(and(eq(programChecks.id, row.id), isNull(programChecks.emailedAt))).returning({ id: programChecks.id });
      let emailed = Boolean(row.emailedAt);
      if (first) {
        const url = programReportUrl(row.token);
        emailed = await sendProgramReportEmail({ email: row.email, name: row.name, report, reportUrl: url });
        if (!emailed) await d.update(programChecks).set({ emailedAt: null }).where(eq(programChecks.id, row.id));
        kitOnProgramReport(row.email, row.name ?? undefined, { score: `${report.passed} of ${checkCount(report)}`, topGap: report.topGap ?? "", topFix: report.topFix ?? "" });
        const summary = summaryOf(report, program);
        if (row.leadId) await d.insert(leadNotes).values({ leadId: row.leadId, body: `${summary}\n\n${url}` }).catch(e => console.warn("[ProgramCheck] Lead note failed:", e));
        const place = (await peopleChecked().catch(() => [] as string[])).indexOf(row.email) + 1;
        const look = place > 0 && place <= AUDITS;
        if (!isTestEmail(row.email))
          notifyOwner({ replyTo: row.email, title: `${look ? `Audit ${place} of ${AUDITS}, have a look at this one. ` : ""}Program check: ${row.name || row.email}, ${report.passed} of ${checkCount(report)} good`, content: `${look ? `The page says you audit the first ${AUDITS} yourself. This is number ${place}. Tap their address to write to them.${place === AUDITS ? " That is the last one, and the page has stopped saying it." : ""}\n\n` : ""}${row.name ? `${row.name}, ` : ""}${row.email}\n\n${summary}\n\nReport: ${url}` }).catch(() => undefined);
      }
      return { report, program, emailed };
    }),

  want: publicProcedure.input(z.object({ token })).mutation(async ({ input }) => {
    const row = await mustFind(input.token);
    if (row.paidAt) return { paid: true, url: null };
    const [first] = await (await db()).update(programChecks).set({ wantedAt: new Date() }).where(and(eq(programChecks.id, row.id), isNull(programChecks.wantedAt))).returning({ id: programChecks.id });
    if (first && !isTestEmail(row.email)) {
      kitOnProgramRewrite(row.email);
      if (row.leadId) await (await db()).insert(leadNotes).values({ leadId: row.leadId, body: `Tapped Write it for me (${REWRITE.price} program rewrite).` }).catch(() => undefined);
      notifyOwner({
        title: `Wants a program rewrite: ${row.name || row.email}`,
        content: `${row.name ? `${row.name}, ` : ""}${row.email} tapped Write it for me and was sent to the ${REWRITE.price} checkout. You get a second email, starting with PAID, when they pay. If it does not come, they stopped before paying, so write to them.\n\nReport: ${programReportUrl(row.token)}`,
      }).catch(() => undefined);
    }
    // If Stripe does not answer, the page says Marin will email them, and he has the alert above.
    const url = await createRewriteCheckout({ reportUrl: programReportUrl(row.token), checkId: row.id, email: row.email })
      .then(c => c.url)
      .catch(e => { console.error("[ProgramCheck] Checkout failed:", e); return null; });
    return { paid: false, url };
  }),

  paid: publicProcedure.input(z.object({ token, sessionId: z.string().regex(/^cs_[A-Za-z0-9_]+$/).max(255) })).mutation(async ({ input }) => {
    const row = await mustFind(input.token);
    if (row.paidAt) return { paid: true };
    const session: any = await retrieveCheckoutSession(input.sessionId);
    if (!isRewriteSession(session) || session.metadata.check_id !== String(row.id)) return { paid: false };
    return { paid: Boolean(await handleRewriteCheckout(session)) };
  }),

  /** The buyer's answers, which Marin needs before writing. Sending again replaces them. */
  answers: publicProcedure.input(z.object({ token, answers: z.record(z.string(), z.string().max(1500)) })).mutation(async ({ input }) => {
    const row = await mustFind(input.token);
    if (!row.paidAt) throw new TRPCError({ code: "FORBIDDEN", message: "This opens after payment." });
    const saved = Object.fromEntries(REWRITE_QUESTIONS.map(q => [q.id, (input.answers[q.id] ?? "").trim()]));
    await (await db()).update(programChecks).set({ rewriteAnswers: saved }).where(eq(programChecks.id, row.id));
    if (!isTestEmail(row.email)) {
      const text = REWRITE_QUESTIONS.map(q => `${q.q}\n${saved[q.id] || "No answer"}`).join("\n\n");
      if (row.leadId) await (await db()).insert(leadNotes).values({ leadId: row.leadId, body: `Answers for the program rewrite\n\n${text}` }).catch(e => console.warn("[ProgramCheck] Lead note failed:", e));
      await notifyOwner({ title: `Ready to write: ${row.name || row.email} answered your questions`, content: `${row.name ? `${row.name}, ` : ""}${row.email} paid and answered. You can write the program now. Email it to them as a spreadsheet by ${deliveryDay(new Date())}. They were promised 3 working days.\n\n${text}\n\n${row.report && row.program ? summaryOf(row.report as unknown as Report, row.program as unknown as Program) : ""}\n\nReport: ${programReportUrl(row.token)}` }).catch(e => console.warn("[ProgramCheck] Owner alert failed:", e));
    }
    return { ok: true };
  }),

  get: publicProcedure.input(z.object({ token })).query(async ({ input }) => {
    const row = await find(input.token);
    if (!row?.report) return null;
    // Reports saved before the fifth check are marked again from the saved program.
    const saved = row.report as unknown as Report;
    const answers = row.answers as { goal: Goal; harder: Harder } | null;
    const report = !saved.checks.ground && row.program && answers ? buildReport(row.program as unknown as Program, answers) : saved;
    return { name: row.name, report, program: row.program as unknown as Program, paid: Boolean(row.paidAt), answered: Boolean(row.rewriteAnswers), expiresAt: row.expiresAt };
  }),
});

/** The name decides the movement, unless the person changed it by hand on screen. */
function keepChoices(clean: Program, raw: { days: unknown[] }): Program {
  const chosen = new Map<string, any>();
  for (const d of raw.days as any[]) for (const e of d?.items ?? []) if (e?.chosen) chosen.set(cleanText(e.name), e.movement);
  for (const d of clean.days) for (const e of d.items) if (chosen.has(e.name)) e.movement = normalizeMovement(chosen.get(e.name)) ?? e.movement;
  return clean;
}
const normalizeMovement = (m: unknown) => normalizeProgram({ days: [{ items: [{ name: "zzz", movement: m }] }] }).days[0]?.items[0].movement;
