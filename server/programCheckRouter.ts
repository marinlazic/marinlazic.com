/**
 * /program-check: leave an email, send a program, get a report on five things.
 *   start   saves the email as a lead and gives the browser a token
 *   read    turns the text or file into exercises for the person to check
 *   report  marks it, saves it, emails it and starts the follow up in Kit
 *   want    "Write it for me": tells Marin, who replies by email
 *   get     the saved report page
 */
import { TRPCError } from "@trpc/server";
import { and, eq, isNull, lt, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod/v4";
import { leadNotes, programChecks } from "../drizzle/schema";
import { CHECK_TITLE, GOALS, HARDER, STATUS_LABEL, buildReport, checkCount, cleanText, normalizeProgram, readableProgram, type CheckId, type Goal, type Harder, type Program, type Report } from "../shared/programCheck";
import { isTestEmail } from "../shared/testData";
import { ENV } from "./_core/env";
import { notifyOwner } from "./_core/notification";
import { publicProcedure, router } from "./_core/trpc";
import { createLead, getDb, trackEvent } from "./db";
import { sendProgramReportEmail } from "./email";
import { kitOnProgramCheckStart, kitOnProgramReport, kitOnProgramRewrite } from "./kit";
import { readProgram } from "./programRead";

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

export const programReportUrl = (t: string) => `${ENV.siteOrigin}/program-check/${t}`;

let busyAlertAt = 0;

export const programCheckRouter = router({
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
        if (!isTestEmail(row.email))
          notifyOwner({ title: `Program check: ${row.name || row.email}, ${report.passed} of ${checkCount(report)} good`, content: `${row.name ? `${row.name}, ` : ""}${row.email}\n\n${summary}\n\nReport: ${url}` }).catch(() => undefined);
      }
      return { report, program, emailed };
    }),

  want: publicProcedure.input(z.object({ token })).mutation(async ({ input }) => {
    const row = await mustFind(input.token);
    const [first] = await (await db()).update(programChecks).set({ wantedAt: new Date() }).where(and(eq(programChecks.id, row.id), isNull(programChecks.wantedAt))).returning({ id: programChecks.id });
    if (first && !isTestEmail(row.email)) {
      kitOnProgramRewrite(row.email);
      if (row.leadId) await (await db()).insert(leadNotes).values({ leadId: row.leadId, body: "Tapped Write it for me (A$249 program rewrite)." }).catch(() => undefined);
      notifyOwner({
        title: `Wants a program rewrite: ${row.name || row.email}`,
        content: `${row.name ? `${row.name}, ` : ""}${row.email} tapped Write it for me (A$249, one payment). The page told them you will email a couple of questions first.\n\nReport: ${programReportUrl(row.token)}`,
      }).catch(() => undefined);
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
    return { name: row.name, report, program: row.program as unknown as Program, wanted: Boolean(row.wantedAt), expiresAt: row.expiresAt };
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

function summaryOf(r: Report, p: Program): string {
  const checks = (Object.keys(r.checks) as CheckId[]).map(id => `${CHECK_TITLE[id]}: ${STATUS_LABEL[r.checks[id]!.status]}. ${r.checks[id]!.finding}`);
  const days = p.days.map(d => `${d.name}: ${d.items.map(e => (e.minutes ? `${e.name} ${e.minutes} min` : `${e.name} ${e.sets}x${e.reps || "?"}`)).join(", ")}`);
  return [`Goal: ${GOALS[r.goal]}`, ...checks, "", "Their week:", ...days].join("\n");
}
