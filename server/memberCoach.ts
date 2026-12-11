// Coach view of the Basic tracker: every member's block at a glance in /admin,
// plus owner alerts when someone reports pain, is very sore, or goes quiet.
import { desc, eq, inArray } from "drizzle-orm";
import { memberPrograms, memberSessionLogs, memberSetLogs, members, type Member } from "../drizzle/schema";
import { getDb } from "./db";
import type { BasicProgram } from "../shared/basicProgram";
import { coachSummary, mentionsPain, QUIET_DAYS, type CoachSummary, type TrackerSession, type TrackerSet } from "../shared/basicTracker";
import { statusGivesAccess } from "../shared/membership";
import { notifyOwner } from "./_core/notification";
import { isTestEmail } from "../shared/testData";

const DAY = 24 * 60 * 60 * 1000;

export type CoachRow = {
  id: number;
  name: string | null;
  email: string;
  status: string;
  access: boolean;
  cancelAtPeriodEnd: boolean;
  refunded: boolean;
  joinedAt: Date;
  program: { id: number; block: number; title: string; startedAt: Date; days: number } | null;
  summary: CoachSummary | null;
};

const toSet = (s: typeof memberSetLogs.$inferSelect): TrackerSet => ({ week: s.week, day: s.day, code: s.code, setIndex: s.setIndex, kg: s.kg, reps: s.reps, doneOn: s.doneOn });
const toSession = (s: typeof memberSessionLogs.$inferSelect): TrackerSession => ({ week: s.week, day: s.day, sleep: s.sleep, energy: s.energy, soreness: s.soreness, note: s.note, finishedOn: s.finishedOn });

/** Every member with their current block, newest members first. */
export async function coachOverview(now = new Date()): Promise<CoachRow[]> {
  const db = await getDb();
  if (!db) return [];
  const all = await db.select().from(members).orderBy(desc(members.createdAt));
  if (!all.length) return [];
  const programs = await db.select().from(memberPrograms).where(inArray(memberPrograms.memberId, all.map(m => m.id))).orderBy(desc(memberPrograms.createdAt), desc(memberPrograms.id));
  const current = new Map<number, (typeof programs)[number]>();
  for (const p of programs) if (!current.has(p.memberId)) current.set(p.memberId, p);
  const ids = Array.from(current.values()).map(p => p.id);
  const sets = ids.length ? await db.select().from(memberSetLogs).where(inArray(memberSetLogs.programId, ids)) : [];
  const sessions = ids.length ? await db.select().from(memberSessionLogs).where(inArray(memberSessionLogs.programId, ids)) : [];

  return all.map(m => {
    const p = current.get(m.id);
    const program = p ? (p.program as BasicProgram) : null;
    return {
      id: m.id,
      name: m.name,
      email: m.email,
      status: m.status,
      access: statusGivesAccess(m.status),
      cancelAtPeriodEnd: m.cancelAtPeriodEnd,
      refunded: Boolean(m.refundedAt),
      joinedAt: m.createdAt,
      program: p && program ? { id: p.id, block: p.block, title: program.title, startedAt: p.createdAt, days: program.days.length } : null,
      summary: p && program
        ? coachSummary(program, p.createdAt, sets.filter(s => s.programId === p.id).map(toSet), sessions.filter(s => s.programId === p.id).map(toSession), now)
        : null,
    };
  });
}

/** One member's current block in full: the program, every set and every session. */
export async function coachMember(memberId: number) {
  const db = await getDb();
  if (!db) return null;
  const [m] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
  if (!m) return null;
  const [p] = await db.select().from(memberPrograms).where(eq(memberPrograms.memberId, memberId)).orderBy(desc(memberPrograms.createdAt), desc(memberPrograms.id)).limit(1);
  if (!p) return { member: { id: m.id, name: m.name, email: m.email, cancelReason: m.cancelReason }, program: null, goals: null, sets: [], sessions: [], summary: null };
  const sets = (await db.select().from(memberSetLogs).where(eq(memberSetLogs.programId, p.id))).map(toSet);
  const sessions = (await db.select().from(memberSessionLogs).where(eq(memberSessionLogs.programId, p.id))).map(toSession);
  const program = p.program as BasicProgram;
  return {
    member: { id: m.id, name: m.name, email: m.email, cancelReason: m.cancelReason },
    program: { ...program, id: p.id, block: p.block, startedAt: p.createdAt },
    goals: p.goals,
    sets,
    sessions,
    summary: coachSummary(program, p.createdAt, sets, sessions),
  };
}

/** Right after a member finishes a session: email Marin if they report pain or are very sore. */
export async function alertOnSession(member: Member, input: { week: number; day: number; soreness?: number; note?: string }) {
  if (isTestEmail(member.email)) return;
  const reasons: string[] = [];
  if (mentionsPain(input.note)) reasons.push(`Their note mentions pain: "${input.note}"`);
  if (input.soreness != null && input.soreness >= 4) reasons.push(`Soreness ${input.soreness} of 5`);
  if (!reasons.length) return;
  await notifyOwner({
    title: `Basic check: ${member.name || member.email}`,
    content: `${member.name || member.email} (${member.email}) finished week ${input.week}, day ${input.day + 1}.\n${reasons.join("\n")}\n\nSee them in /admin, Members.`,
  }).catch(() => {});
}

/** Daily: email Marin once on the day an active member reaches 14 days with nothing logged. */
export async function runQuietAlerts(now = new Date()): Promise<number> {
  const rows = await coachOverview(now);
  const quiet = rows.filter(r => {
    if (!r.access || r.cancelAtPeriodEnd || !r.program || !r.summary || isTestEmail(r.email)) return false;
    const since = r.summary.lastLogOn ? new Date(`${r.summary.lastLogOn}T12:00:00`) : r.program.startedAt;
    return Math.floor((now.getTime() - since.getTime()) / DAY) === QUIET_DAYS;
  });
  if (!quiet.length) return 0;
  await notifyOwner({
    title: `Basic: ${quiet.length} member${quiet.length === 1 ? "" : "s"} gone quiet`,
    content: `Nothing logged for ${QUIET_DAYS} days:\n${quiet.map(r => `- ${r.name || r.email} (${r.email}), block ${r.program?.block}, ${r.summary?.sessionsDone} sessions done`).join("\n")}\n\nA short personal email now keeps people from cancelling.`,
  }).catch(() => {});
  return quiet.length;
}
