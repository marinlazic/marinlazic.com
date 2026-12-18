import { describe, expect, it } from "vitest";
import { buildProgram, programExerciseNames, type BasicGoals } from "../shared/basicProgram";
import { buildBasicProgramHtml } from "./basicPdf";

const goalsList: BasicGoals["goal"][] = ["strength", "muscle", "fat-loss", "athletic", "general"];
const equipList: BasicGoals["equipment"][] = ["gym", "dumbbells", "bodyweight"];
const levels: BasicGoals["level"][] = ["new", "some", "experienced"];

function all(): BasicGoals[] {
  const out: BasicGoals[] = [];
  for (const goal of goalsList) for (const equipment of equipList) for (const level of levels) for (const days of [2, 3, 4])
    out.push({ goal, equipment, level, days, limits: [], sport: "", notes: "" });
  return out;
}

describe("Basic program builder", () => {
  it("builds every combination with pairs, a mobility pair on the main lift and 4 weeks", () => {
    for (const g of all()) {
      const p = buildProgram(g);
      expect(p.days).toHaveLength(g.days);
      for (const d of p.days) {
        const main = d.pairs.find(pair => pair.exercises.some(e => e.role === "main"))!;
        expect(main.exercises.map(e => e.role)).toEqual(["main", "mobility"]);
        for (const pair of d.pairs) {
          expect(pair.exercises.length).toBeGreaterThanOrEqual(2);
          for (const e of pair.exercises) expect(e.weeks).toHaveLength(4);
        }
      }
      const text = JSON.stringify(p).toLowerCase();
      expect(text).not.toMatch(/tempo|\blb\b|pound|pad the bar/);
    }
  });

  it("gives each day a different main lift", () => {
    for (const g of all()) {
      const p = buildProgram(g);
      const mains = p.days.map(d => d.pairs.flatMap(x => x.exercises).find(e => e.role === "main")!.name);
      expect(new Set(mains).size).toBe(mains.length);
    }
  });

  it("swaps the main lifts in the next block", () => {
    const g: BasicGoals = { goal: "strength", equipment: "gym", level: "some", days: 3, limits: [], sport: "", notes: "" };
    const b1 = buildProgram(g, 1);
    const b2 = buildProgram(g, 2, b1);
    const mains = (p: typeof b1) => p.days.map(d => d.pairs.flatMap(x => x.exercises).find(e => e.role === "main")!.name);
    for (const m of mains(b2)) expect(mains(b1)).not.toContain(m);
  });

  it("keeps away from a sore knee", () => {
    const p = buildProgram({ goal: "athletic", equipment: "gym", level: "some", days: 4, limits: ["knee"], sport: "", notes: "" });
    expect(programExerciseNames(p)).not.toContain("Box jump");
    expect(programExerciseNames(p)).not.toContain("Rear foot elevated split squat");
  });

  it("renders the PDF page with the name and a kg box", () => {
    const goals: BasicGoals = { goal: "muscle", equipment: "gym", level: "new", days: 2, limits: [], sport: "", notes: "<b>x</b>" };
    const html = buildBasicProgramHtml({ name: "Sam Smith", goals, program: buildProgram(goals) });
    expect(html).toContain("Sam, here is");
    expect(html).toContain('class="box"');
    expect(html).toContain("Your four weeks.");
    expect(html).toContain("Day 28");
    expect(html).toContain("<svg");
    expect(html).not.toContain("<b>x</b>");
  });
});

describe("Basic program builder, detailed answers", () => {
  const base: BasicGoals = goalsFor({});
  function goalsFor(extra: Partial<BasicGoals>): BasicGoals {
    return { goal: "strength", equipment: "gym", level: "some", days: 3, limits: [], sport: "", notes: "", injuryNote: "", minutes: 60, stage: "none", season: "none", eventDate: "", dislikes: "", best: {}, ...extra } as BasicGoals;
  }
  const allNames = (p: ReturnType<typeof buildProgram>) => p.days.flatMap(d => d.pairs.flatMap(x => x.exercises.map(e => e.name)));

  it("shortens a 30 minute session and lengthens a 75 minute one", () => {
    const pairs = (m: number) => buildProgram(goalsFor({ minutes: m })).days[0].pairs.length;
    expect(pairs(30)).toBeLessThan(pairs(60));
    expect(pairs(75)).toBeGreaterThan(pairs(60));
  });

  it("leaves out exercises the member hates", () => {
    const p = buildProgram(goalsFor({ dislikes: "lunges, step ups", goal: "fat-loss" }));
    for (const n of allNames(p)) expect(n.toLowerCase()).not.toMatch(/lunge|step up/);
  });

  it("prints kg targets from the best set of 5", () => {
    const p = buildProgram(goalsFor({ best: { squat: 100 } }));
    const squat = p.days.flatMap(d => d.pairs.flatMap(x => x.exercises)).find(e => e.name === "Back squat")!;
    expect(squat.weeks[0].load).toContain("Aim near 100 kg");
    expect(squat.weeks[1].load).toContain("about 92.5 kg");
  });

  it("adds bone loading for a woman after menopause, and no jumps at 60 and over", () => {
    const p = buildProgram(goalsFor({ sex: "female", age: "60+", stage: "menopause", goal: "athletic" }));
    const names = allNames(p);
    expect(names).toContain("Heel drops");
    expect(names).not.toContain("Box jump");
    expect(names).not.toContain("Pogo hops");
    expect(p.rules.join(" ")).toMatch(/bone/i);
  });

  it("adds the in season rule and keeps the injury note", () => {
    const p = buildProgram(goalsFor({ season: "in", sport: "water polo", limits: ["hip"], injuryNote: "left hip flexor" }));
    expect(p.rules.join(" ")).toContain("48 hours before a game");
    expect(p.rules.join(" ")).toContain("left hip flexor");
    expect(allNames(p)).not.toContain("Lateral lunge");
  });

  it("still reads answers saved before the new questions", () => {
    expect(() => buildProgram({ goal: "muscle", level: "new", equipment: "dumbbells", days: 2, limits: ["knee"], sport: "", notes: "" } as BasicGoals)).not.toThrow();
    expect(base.minutes).toBe(60);
  });
});
