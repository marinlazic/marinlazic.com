// Basic: the member's programs.
// - saveGoalsAndBuild: the goals form. Builds the program at once and emails it.
// - runMemberProgramCycle: daily job. Day 24 of a block sends the check in
//   email. Day 28 builds the next block with new exercises and emails it.
// - The PDF is rendered on demand from the saved row (see registerProgramRoutes).
import type { Express, Request, Response } from "express";
import { and, desc, eq } from "drizzle-orm";
import { memberPrograms, members, type Member, type MemberProgram } from "../drizzle/schema";
import { getDb } from "./db";
import { buildProgram, goalsSchema, type BasicGoals, type BasicProgram } from "../shared/basicProgram";
import { statusGivesAccess } from "../shared/membership";
import { renderBasicProgramPdf } from "./basicPdf";
import { sendMemberBlockReportEmail, sendMemberCheckinEmail, sendMemberProgramEmail, sendMemberWeeklyEmail } from "./email";
import { logsByProgramId } from "./memberLogs";
import { WEEK_FOCUS, coachSummary, loggedLifts, sessionsInWeek } from "../shared/basicTracker";
import { loginUrlFor, memberFromRequest } from "./members";
import { sdk } from "./_core/sdk";
import { notifyOwner } from "./_core/notification";
import { isTestEmail } from "../shared/testData";

const DAY = 24 * 60 * 60 * 1000;
const BLOCK_DAYS = 28;
const CHECKIN_DAY = 24;
const REBUILD_WINDOW_DAYS = 21;

export async function programsForMember(memberId: number): Promise<MemberProgram[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(memberPrograms).where(eq(memberPrograms.memberId, memberId)).orderBy(desc(memberPrograms.createdAt), desc(memberPrograms.id));
}

/** What the member page shows. */
export async function programSummaryForMember(memberId: number) {
  const rows = await programsForMember(memberId);
  const current = rows[0];
  return {
    goals: current ? (current.goals as BasicGoals) : null,
    current: current
      ? {
          id: current.id,
          block: current.block,
          title: (current.program as BasicProgram).title,
          summary: (current.program as BasicProgram).summary,
          createdAt: current.createdAt,
          nextAt: new Date(current.createdAt.getTime() + BLOCK_DAYS * DAY),
          days: (current.program as BasicProgram).days.map(d => ({ title: d.title, exercises: d.pairs.flatMap(p => p.exercises.map(e => `${e.code} ${e.name}`)) })),
          program: current.program as BasicProgram,
        }
      : null,
    earlier: rows.slice(1).map(r => ({ id: r.id, block: r.block, title: (r.program as BasicProgram).title, createdAt: r.createdAt })),
  };
}

/** Never throws: an email failure must not stop the program being saved. */
async function emailProgram(member: Member, row: MemberProgram) {
  try {
    const program = row.program as BasicProgram;
    const sent = await sendMemberProgramEmail({ email: member.email, name: member.name, block: row.block, goalLabel: program.goalLabel, loginUrl: await loginUrlFor(member.email) });
    if (sent) {
      const db = await getDb();
      await db?.update(memberPrograms).set({ emailedAt: new Date() }).where(eq(memberPrograms.id, row.id));
    }
  } catch (e) {
    console.warn("[Programs] Program email failed:", e);
  }
}

/**
 * The goals form. A new member gets block 1. Changing answers rebuilds the
 * current block, unless it is 21 days or older, then it starts the next block.
 */
export async function saveGoalsAndBuild(member: Member, goalsIn: BasicGoals): Promise<MemberProgram> {
  const db = await getDb();
  if (!db) throw new Error("Database not configured");
  const goals = goalsSchema.parse(goalsIn);
  const rows = await programsForMember(member.id);
  const latest = rows[0];
  const ageDays = latest ? (Date.now() - latest.createdAt.getTime()) / DAY : 0;

  let row: MemberProgram;
  if (latest && ageDays < REBUILD_WINDOW_DAYS) {
    const prev = rows[1];
    const prevLogged = prev ? loggedLifts(prev.program as BasicProgram, (await logsByProgramId(prev.id)).sets) : undefined;
    const program = buildProgram(goals, latest.block, (prev?.program as BasicProgram) ?? null, prevLogged);
    const updated = await db
      .update(memberPrograms)
      .set({ goals, program: program as unknown as Record<string, unknown> })
      .where(eq(memberPrograms.id, latest.id))
      .returning();
    row = updated[0];
  } else {
    const block = (latest?.block ?? 0) + 1;
    const latestLogged = latest ? loggedLifts(latest.program as BasicProgram, (await logsByProgramId(latest.id)).sets) : undefined;
    const program = buildProgram(goals, block, (latest?.program as BasicProgram) ?? null, latestLogged);
    const inserted = await db
      .insert(memberPrograms)
      .values({ memberId: member.id, block, goals, program: program as unknown as Record<string, unknown> })
      .returning();
    row = inserted[0];
  }
  if (!latest || row.id !== latest.id) {
    await emailProgram(member, row);
    if (!latest && !isTestEmail(member.email)) {
      notifyOwner({
        title: `Basic program built for ${member.name || member.email}`,
        content: `Goal: ${goals.goal}\nLevel: ${goals.level}\nEquipment: ${goals.equipment}\nDays: ${goals.days}\nWork around: ${goals.limits.join(", ") || "nothing"}\nSport: ${goals.sport || "-"}\nNotes: ${goals.notes || "-"}`,
      }).catch(() => {});
    }
  }
  return row;
}

/**
 * Daily job for every active member's current block:
 * - days 7, 14, 21: weekly progress email for the week just finished
 * - day 24: check in email
 * - day 28: end of block report, then the next block with kg set from the logs
 */
export async function runMemberProgramCycle(now = new Date()): Promise<{ weekly: number; checkins: number; reports: number; built: number }> {
  const db = await getDb();
  const counts = { weekly: 0, checkins: 0, reports: 0, built: 0 };
  if (!db) return counts;
  const all = await db.select().from(members);
  for (const m of all) {
    if (!statusGivesAccess(m.status)) continue;
    const rows = await programsForMember(m.id);
    const latest = rows[0];
    if (!latest) continue;
    const ageDays = (now.getTime() - latest.createdAt.getTime()) / DAY;
    const program = latest.program as BasicProgram;
    try {
      const logs = await logsByProgramId(latest.id);
      const summary = coachSummary(program, latest.createdAt, logs.sets, logs.sessions, now);
      const lifts = summary.lifts.map(l => ({ name: l.name, week1: l.week1, best: l.best, change: l.change }));
      if (ageDays >= BLOCK_DAYS) {
        if (!latest.reportSentAt) {
          const sent = await sendMemberBlockReportEmail({
            email: m.email,
            name: m.name,
            block: latest.block,
            done: summary.sessionsDone,
            total: summary.sessionsTotal,
            lifts,
            feel: summary.feel,
            loginUrl: await loginUrlFor(m.email),
          });
          // Marked even when email is off, so a failed send never blocks the next block.
          await db.update(memberPrograms).set({ reportSentAt: now }).where(eq(memberPrograms.id, latest.id));
          if (sent) counts.reports++;
        }
        const goals = goalsSchema.parse(latest.goals);
        const block = latest.block + 1;
        const next = buildProgram(goals, block, program, loggedLifts(program, logs.sets));
        const inserted = await db
          .insert(memberPrograms)
          .values({ memberId: m.id, block, goals, program: next as unknown as Record<string, unknown>, createdAt: now })
          .returning();
        await emailProgram(m, inserted[0]);
        counts.built++;
        continue;
      }
      const week = Math.floor(ageDays / 7);
      if (week >= 1 && week <= 3 && latest.weeklySent < week) {
        const sent = await sendMemberWeeklyEmail({
          email: m.email,
          name: m.name,
          block: latest.block,
          week,
          done: sessionsInWeek(logs.sessions, week),
          perWeek: program.days.length,
          lifts,
          nextFocus: WEEK_FOCUS[week + 1] ?? "",
          loginUrl: await loginUrlFor(m.email),
        });
        await db.update(memberPrograms).set({ weeklySent: week }).where(eq(memberPrograms.id, latest.id));
        if (sent) counts.weekly++;
      }
      if (ageDays >= CHECKIN_DAY && !latest.checkinSentAt) {
        const sent = await sendMemberCheckinEmail({ email: m.email, name: m.name, block: latest.block, loginUrl: await loginUrlFor(m.email) });
        if (sent) {
          await db.update(memberPrograms).set({ checkinSentAt: now }).where(eq(memberPrograms.id, latest.id));
          counts.checkins++;
        }
      }
    } catch (e) {
      console.warn("[Programs] Cycle failed for member", m.id, e);
    }
  }
  return counts;
}

async function isAdmin(req: Request): Promise<boolean> {
  try {
    const user = await sdk.authenticateRequest(req);
    return user.role === "admin";
  } catch {
    return false;
  }
}

function sendPdf(res: Response, pdf: Buffer, filename: string) {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  res.send(pdf);
}

export function registerProgramRoutes(app: Express) {
  // The member's own program as a PDF.
  app.get("/api/members/program/:id/pdf", async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const db = await getDb();
    if (!db || !Number.isInteger(id)) {
      res.status(404).send("Program not found");
      return;
    }
    const admin = await isAdmin(req);
    const member = admin ? null : await memberFromRequest(req);
    if (!admin && (!member || !statusGivesAccess(member.status))) {
      res.redirect(302, "/members");
      return;
    }
    const where = admin ? eq(memberPrograms.id, id) : and(eq(memberPrograms.id, id), eq(memberPrograms.memberId, member!.id));
    const row = (await db.select().from(memberPrograms).where(where).limit(1))[0];
    if (!row) {
      res.status(404).send("Program not found");
      return;
    }
    const owner = member ?? (await db.select().from(members).where(eq(members.id, row.memberId)).limit(1))[0];
    try {
      const pdf = await renderBasicProgramPdf({ name: owner?.name, goals: row.goals as BasicGoals, program: row.program as BasicProgram, startDate: row.createdAt });
      sendPdf(res, pdf, `marinlazic-program-block-${row.block}.pdf`);
    } catch (e) {
      console.error("[Programs] PDF failed:", e);
      res.status(500).send("The PDF could not be made. Try again in a minute, or reply to your welcome email.");
    }
  });

  // Admin: try the builder with any answers, without a member.
  // /api/admin/basic-preview?goal=strength&level=some&equipment=gym&days=3&limits=knee&block=1
  app.get("/api/admin/basic-preview", async (req: Request, res: Response) => {
    if (!(await isAdmin(req))) {
      res.status(403).send("Admin only");
      return;
    }
    const q = req.query as Record<string, string | undefined>;
    const parsed = goalsSchema.safeParse({
      goal: q.goal ?? "strength",
      level: q.level ?? "some",
      equipment: q.equipment ?? "gym",
      days: Number(q.days ?? 3),
      limits: q.limits ? q.limits.split(",").filter(Boolean) : [],
      sport: q.sport ?? "",
      notes: q.notes ?? "",
    });
    if (!parsed.success) {
      res.status(400).json(parsed.error.flatten());
      return;
    }
    const block = Math.max(1, Math.min(12, Number(q.block ?? 1) || 1));
    let previous: BasicProgram | null = null;
    for (let b = 1; b < block; b++) previous = buildProgram(parsed.data, b, previous);
    const program = buildProgram(parsed.data, block, previous);
    if (q.format === "json") {
      res.json(program);
      return;
    }
    const pdf = await renderBasicProgramPdf({ name: q.name ?? "Preview", goals: parsed.data, program });
    sendPdf(res, pdf, `preview-block-${block}.pdf`);
  });
}
