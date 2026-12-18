import { describe, expect, it } from "vitest";
import { prefillFromAssessment } from "../shared/coachingPrefill";
import { intakeSchema } from "../shared/coaching";

describe("start questions after an assessment", () => {
  const answers = {
    name: "Sam",
    "primary-goal": "strength",
    "goals-detail": "Deadlift 150 kg by June",
    sport: "golf",
    "training-frequency": "3",
    "current-injuries": "minor",
    "injury-detail": "Left knee after long runs",
    "has-whoop": "yes",
    "training-history": "Gym on and off for 10 years",
  };

  it("fills what the assessment already asked", () => {
    const p = prefillFromAssessment(answers);
    expect(p.name).toBe("Sam");
    expect(p.sport).toBe("Golf");
    expect(p.goal).toBe("Build strength and muscle. Deadlift 150 kg by June");
    expect(p.daysPerWeek).toBe(3);
    expect(p.injuriesNow).toBe("Minor niggles that don't stop me. Left knee after long runs");
    expect(p.wearable).toBe("WHOOP");
    expect(p.otherTraining).toContain("10 years");
  });

  it("leaves out what they didn't answer, and gives valid values", () => {
    const p = prefillFromAssessment({ "training-frequency": "6+", "has-whoop": "other-wearable" });
    expect(p).toEqual({ daysPerWeek: 5 });
    const shape = intakeSchema.shape;
    expect(shape.daysPerWeek.safeParse(p.daysPerWeek).success).toBe(true);
  });

  it("copes with no assessment", () => {
    expect(prefillFromAssessment(null)).toEqual({});
  });
});
