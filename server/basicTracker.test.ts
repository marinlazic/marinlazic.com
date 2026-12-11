import { describe, expect, it } from "vitest";
import { buildProgram, goalsSchema } from "../shared/basicProgram";
import { coachSummary, e1rm, mentionsPain, programWeek, type TrackerSession, type TrackerSet } from "../shared/basicTracker";

const program = buildProgram(goalsSchema.parse({ goal: "strength", level: "some", equipment: "gym", days: 3, limits: [], sport: "", notes: "" }));
const start = new Date("2026-12-01T09:00:00");
const at = (d: string) => new Date(`${d}T10:00:00`);
const main = (di: number) => program.days[di].pairs.flatMap(p => p.exercises).find(e => e.role === "main")!;
const set = (week: number, day: number, kg: number, reps: number, on: string): TrackerSet => ({ week, day, code: main(day).code, setIndex: 0, kg, reps, doneOn: on });
const session = (week: number, day: number, on: string, extra: Partial<TrackerSession> = {}): TrackerSession => ({ week, day, sleep: 4, energy: 4, soreness: 2, note: null, finishedOn: on, ...extra });

describe("Basic tracker maths", () => {
  it("estimates 1RM with Epley and ignores bad input", () => {
    expect(e1rm(100, 5)).toBe(116.5);
    expect(e1rm(null, 5)).toBeNull();
    expect(e1rm(100, 20)).toBeNull();
  });

  it("finds the program week", () => {
    expect(programWeek(start, at("2026-12-01"))).toBe(1);
    expect(programWeek(start, at("2026-12-09"))).toBe(2);
    expect(programWeek(start, at("2027-01-10"))).toBe(5);
  });

  it("spots pain words, not ordinary ones", () => {
    expect(mentionsPain("knee hurts on the way down")).toBe(true);
    expect(mentionsPain("Tweaked my back")).toBe(true);
    expect(mentionsPain("felt great, painted the fence after")).toBe(false);
    expect(mentionsPain(null)).toBe(false);
  });

  it("counts sessions, tracks lift change and stays clean when on track", () => {
    const sets = [set(1, 0, 100, 5, "2026-12-01"), set(2, 0, 105, 5, "2026-12-08")];
    const sessions = [0, 1, 2].map(d => session(1, d, "2026-12-0" + (d + 1))).concat([session(2, 0, "2026-12-08")]);
    const s = coachSummary(program, start, sets, sessions, at("2026-12-09"));
    expect(s.week).toBe(2);
    expect(s.sessionsTotal).toBe(12);
    expect(s.sessionsExpected).toBe(3);
    expect(s.sessionsDone).toBe(4);
    expect(s.lifts[0].week1).toBe(116.5);
    expect(s.lifts[0].change).toBe(6);
    expect(s.flags).toEqual([]);
  });

  it("flags quiet, pain, soreness and a lift going backwards", () => {
    const sets = [set(1, 0, 100, 5, "2026-12-01"), set(2, 0, 80, 5, "2026-12-02")];
    const sessions = [session(1, 0, "2026-12-02", { soreness: 5, note: "Lower back pain on deadlifts" })];
    const s = coachSummary(program, start, sets, sessions, at("2026-12-20"));
    const kinds = s.flags.map(f => f.kind);
    expect(kinds).toContain("quiet");
    expect(kinds).toContain("pain");
    expect(kinds).toContain("sore");
    expect(kinds).toContain("down");
  });

  it("flags a member who is behind but still logging", () => {
    const sessions = [session(1, 0, "2026-12-14")];
    const s = coachSummary(program, start, [], sessions, at("2026-12-16"));
    expect(s.week).toBe(3);
    expect(s.flags.map(f => f.kind)).toEqual(["behind"]);
  });
});
