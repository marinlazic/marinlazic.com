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
    expect(html).not.toContain("<b>x</b>");
  });
});
