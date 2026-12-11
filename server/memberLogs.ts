// Basic tracker: members tick sets and finish sessions on /members.
// Every set is a row (kg, reps, date). A finished session keeps sleep, energy
// and soreness. Only the member who owns the program can read or write it.
import { and, eq } from "drizzle-orm";
import { memberPrograms, memberSessionLogs, memberSetLogs, type Member } from "../drizzle/schema";
import { getDb } from "./db";

export type SetInput = { programId: number; week: number; day: number; code: string; setIndex: number; kg: number | null; reps: number | null; doneOn: string; done: boolean };
export type FinishInput = { programId: number; week: number; day: number; sleep?: number; energy?: number; soreness?: number; note?: string; finishedOn: string };

async function ownsProgram(member: Member, programId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const rows = await db
    .select({ id: memberPrograms.id })
    .from(memberPrograms)
    .where(and(eq(memberPrograms.id, programId), eq(memberPrograms.memberId, member.id)))
    .limit(1);
  return rows.length > 0;
}

/** Everything the member logged for one program. */
export async function logsForProgram(member: Member, programId: number) {
  const db = await getDb();
  if (!db || !(await ownsProgram(member, programId))) return { sets: [], sessions: [] };
  const sets = await db.select().from(memberSetLogs).where(eq(memberSetLogs.programId, programId));
  const sessions = await db.select().from(memberSessionLogs).where(eq(memberSessionLogs.programId, programId));
  return {
    sets: sets.map(s => ({ week: s.week, day: s.day, code: s.code, setIndex: s.setIndex, kg: s.kg, reps: s.reps, doneOn: s.doneOn })),
    sessions: sessions.map(s => ({ week: s.week, day: s.day, sleep: s.sleep, energy: s.energy, soreness: s.soreness, note: s.note, finishedOn: s.finishedOn })),
  };
}

/** Ticks a set (saves kg, reps and date) or unticks it. */
export async function saveSet(member: Member, input: SetInput): Promise<boolean> {
  const db = await getDb();
  if (!db || !(await ownsProgram(member, input.programId))) return false;
  const slot = and(
    eq(memberSetLogs.programId, input.programId),
    eq(memberSetLogs.week, input.week),
    eq(memberSetLogs.day, input.day),
    eq(memberSetLogs.code, input.code),
    eq(memberSetLogs.setIndex, input.setIndex),
  );
  if (!input.done) {
    await db.delete(memberSetLogs).where(slot);
    return true;
  }
  await db
    .insert(memberSetLogs)
    .values({ memberId: member.id, programId: input.programId, week: input.week, day: input.day, code: input.code, setIndex: input.setIndex, kg: input.kg, reps: input.reps, doneOn: input.doneOn })
    .onConflictDoUpdate({
      target: [memberSetLogs.programId, memberSetLogs.week, memberSetLogs.day, memberSetLogs.code, memberSetLogs.setIndex],
      set: { kg: input.kg, reps: input.reps, doneOn: input.doneOn },
    });
  return true;
}

/** Finishes a session with how the member felt. Saving again updates it. */
export async function finishSession(member: Member, input: FinishInput): Promise<boolean> {
  const db = await getDb();
  if (!db || !(await ownsProgram(member, input.programId))) return false;
  const values = { sleep: input.sleep ?? null, energy: input.energy ?? null, soreness: input.soreness ?? null, note: input.note || null, finishedOn: input.finishedOn };
  await db
    .insert(memberSessionLogs)
    .values({ memberId: member.id, programId: input.programId, week: input.week, day: input.day, ...values })
    .onConflictDoUpdate({ target: [memberSessionLogs.programId, memberSessionLogs.week, memberSessionLogs.day], set: values });
  return true;
}

/** All logs for a program, for the daily jobs (no owner check). */
export async function logsByProgramId(programId: number) {
  const db = await getDb();
  if (!db) return { sets: [], sessions: [] };
  const sets = await db.select().from(memberSetLogs).where(eq(memberSetLogs.programId, programId));
  const sessions = await db.select().from(memberSessionLogs).where(eq(memberSessionLogs.programId, programId));
  return {
    sets: sets.map(s => ({ week: s.week, day: s.day, code: s.code, setIndex: s.setIndex, kg: s.kg, reps: s.reps, doneOn: s.doneOn })),
    sessions: sessions.map(s => ({ week: s.week, day: s.day, sleep: s.sleep, energy: s.energy, soreness: s.soreness, note: s.note, finishedOn: s.finishedOn })),
  };
}
