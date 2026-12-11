// Basic tracker maths, shared by the member page and the coach dashboard.
import type { BasicProgram } from "./basicProgram";

export type TrackerSet = { week: number; day: number; code: string; setIndex: number; kg: number | null; reps: number | null; doneOn: string };
export type TrackerSession = { week: number; day: number; sleep: number | null; energy: number | null; soreness: number | null; note: string | null; finishedOn: string };

const DAY = 24 * 60 * 60 * 1000;
export const QUIET_DAYS = 14;
const PAIN_WORDS = /\b(pain|painful|hurt|hurts|hurting|injur\w*|tweak\w*|strain\w*|sharp|twinge)\b/i;

/** Estimated 1RM (Epley), rounded to 0.5 kg. */
export function e1rm(kg: number | null, reps: number | null): number | null {
  if (!kg || !reps || reps < 1 || reps > 15) return null;
  return Math.round(kg * (1 + reps / 30) * 2) / 2;
}

/** True when a session note mentions pain or an injury. */
export function mentionsPain(note: string | null | undefined): boolean {
  return Boolean(note && PAIN_WORDS.test(note));
}

/** The program week (1 to 4) a date falls in. 5 means the block is over. */
export function programWeek(startedAt: Date, now: Date): number {
  return Math.max(1, Math.min(5, Math.floor((now.getTime() - startedAt.getTime()) / (7 * DAY)) + 1));
}

export type LiftProgress = { day: number; code: string; name: string; week1: number | null; best: number | null; bestWeek: number | null; change: number | null };
export type CoachFlag = { kind: "quiet" | "behind" | "down" | "pain" | "sore" | "tired"; text: string };

export type CoachSummary = {
  week: number;
  sessionsDone: number;
  sessionsTotal: number;
  sessionsExpected: number;
  setsLogged: number;
  lastLogOn: string | null;
  lifts: LiftProgress[];
  feel: { sleep: number | null; energy: number | null; soreness: number | null };
  notes: { week: number; day: number; on: string; note: string }[];
  flags: CoachFlag[];
};

const avg = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => typeof x === "number");
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
};

/** One member's block at a glance, with the things a coach should look at. */
export function coachSummary(program: BasicProgram, startedAt: Date, sets: TrackerSet[], sessions: TrackerSession[], now = new Date()): CoachSummary {
  const days = program.days.length;
  const week = programWeek(startedAt, now);
  const sessionsTotal = days * 4;
  // Sessions they should have done by now: every day of each full week gone.
  const sessionsExpected = Math.min(sessionsTotal, (week - 1) * days);
  const sessionsDone = new Set(sessions.map(s => `${s.week}.${s.day}`)).size;

  const dates = [...sets.map(s => s.doneOn), ...sessions.map(s => s.finishedOn)].sort();
  const lastLogOn = dates.length ? dates[dates.length - 1] : null;

  // Main lift of each day: week 1 best e1RM against the best since.
  const lifts: LiftProgress[] = [];
  program.days.forEach((d, di) => {
    const main = d.pairs.flatMap(p => p.exercises).find(e => e.role === "main" && e.loadBox);
    if (!main) return;
    const bestIn = (w: number) => {
      let b: number | null = null;
      for (const s of sets) if (s.day === di && s.code === main.code && s.week === w) {
        const v = e1rm(s.kg, s.reps);
        if (v != null && (b == null || v > b)) b = v;
      }
      return b;
    };
    const week1 = bestIn(1);
    let best: number | null = null;
    let bestWeek: number | null = null;
    for (let w = 2; w <= 4; w++) {
      const v = bestIn(w);
      if (v != null && (best == null || v > best)) { best = v; bestWeek = w; }
    }
    lifts.push({ day: di, code: main.code, name: main.name, week1, best, bestWeek, change: week1 != null && best != null ? Math.round((best - week1) * 2) / 2 : null });
  });

  const recent = [...sessions].sort((a, b) => (a.finishedOn < b.finishedOn ? 1 : -1)).slice(0, 3);
  const feel = { sleep: avg(recent.map(s => s.sleep)), energy: avg(recent.map(s => s.energy)), soreness: avg(recent.map(s => s.soreness)) };
  const notes = [...sessions]
    .filter(s => s.note)
    .sort((a, b) => (a.finishedOn < b.finishedOn ? 1 : -1))
    .map(s => ({ week: s.week, day: s.day, on: s.finishedOn, note: s.note as string }));

  const flags: CoachFlag[] = [];
  const quietSince = lastLogOn ? new Date(`${lastLogOn}T12:00:00`) : startedAt;
  const quietDays = Math.floor((now.getTime() - quietSince.getTime()) / DAY);
  if (quietDays >= QUIET_DAYS) flags.push({ kind: "quiet", text: lastLogOn ? `Nothing logged for ${quietDays} days` : `Nothing logged since the block started ${quietDays} days ago` });
  else if (sessionsExpected > 0 && sessionsDone < sessionsExpected - days) flags.push({ kind: "behind", text: `${sessionsDone} of ${sessionsExpected} sessions done so far` });
  for (const l of lifts) {
    // A real drop, not a deload week: more than 5% under week 1.
    if (l.week1 != null && l.best != null && l.best < l.week1 * 0.95) flags.push({ kind: "down", text: `${l.name} down ${Math.abs(l.change ?? 0)} kg from week 1` });
  }
  const painNote = notes.find(n => mentionsPain(n.note));
  if (painNote) flags.push({ kind: "pain", text: `Note mentions pain: "${painNote.note.slice(0, 80)}"` });
  const last = recent[0];
  if (last?.soreness != null && last.soreness >= 4) flags.push({ kind: "sore", text: `Soreness ${last.soreness} of 5 last session` });
  if (feel.sleep != null && feel.sleep <= 2 || feel.energy != null && feel.energy <= 2) flags.push({ kind: "tired", text: `Low sleep or energy (sleep ${feel.sleep ?? "-"}, energy ${feel.energy ?? "-"})` });

  return { week, sessionsDone, sessionsTotal, sessionsExpected, setsLogged: sets.length, lastLogOn, lifts, feel, notes, flags };
}

/** Best estimated 1RM per main lift name over the whole block, for the next block's kg. */
export function loggedLifts(program: BasicProgram, sets: TrackerSet[]): Record<string, number> {
  const out: Record<string, number> = {};
  program.days.forEach((d, di) => {
    for (const ex of d.pairs.flatMap(p => p.exercises)) {
      if (ex.role !== "main" || !ex.loadBox) continue;
      for (const s of sets) {
        if (s.day !== di || s.code !== ex.code) continue;
        const v = e1rm(s.kg, s.reps);
        if (v != null && (out[ex.name] == null || v > out[ex.name])) out[ex.name] = v;
      }
    }
  });
  return out;
}

/** Sessions finished in one week of the block. */
export function sessionsInWeek(sessions: TrackerSession[], week: number): number {
  return new Set(sessions.filter(s => s.week === week).map(s => s.day)).size;
}

/** What next week is about, for the weekly email. */
export const WEEK_FOCUS: Record<number, string> = {
  2: "Week 2 is volume. More sets at about 90% of your week 1 number. Keep every rep clean.",
  3: "Week 3 is the heaviest week. Closer to your week 1 number, same clean reps.",
  4: "Week 4 is test week. Ramp up to a top set again and try to beat week 1.",
};
