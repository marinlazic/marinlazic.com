import { describe, expect, it } from "vitest";
import { QUESTIONS, BASE_QUESTION_COUNT, isQuestionShown } from "../shared/assessment";
import { PROGRAMS } from "../shared/programs";
import { SPORT_PROGRAM, matchProgram, pickOffer } from "../shared/offer";

describe("one matched offer", () => {
  it("gives an athlete the program for their sport", () => {
    const offer = pickOffer({ occupation: "athlete", sport: "swimming", commitment: "ready", "help-type": "unsure" });
    expect(offer.kind).toBe("program");
    expect(offer.program?.slug).toBe("strength-for-swimmers");
  });

  it("picks the water polo program by goal", () => {
    expect(pickOffer({ occupation: "athlete", sport: "water-polo", "primary-goal": "strength" }).program?.slug).toBe("water-polo-hypertrophy");
    expect(pickOffer({ occupation: "athlete", sport: "water-polo", "primary-goal": "performance" }).program?.slug).toBe("water-polo-max-strength-and-power");
  });

  it("sends an athlete in a sport with no program to the library", () => {
    expect(pickOffer({ occupation: "athlete", sport: "other", commitment: "all-in" })).toMatchObject({ kind: "library" });
    expect(pickOffer({ occupation: "athlete" })).toMatchObject({ kind: "library" });
  });

  it("gives coaching to anyone who asks for it, athletes included, and still names their program", () => {
    const offer = pickOffer({ occupation: "athlete", sport: "golf", "help-type": "one-to-one" });
    expect(offer.kind).toBe("coaching");
    expect(offer.program?.slug).toBe("strength-for-golfers");
  });

  it("gives coaching to a founder who is ready, with the leader program second", () => {
    const offer = pickOffer({ occupation: "executive", commitment: "ready", "help-type": "unsure" });
    expect(offer.kind).toBe("coaching");
    expect(offer.program?.slug).toBe("leader-performance-program");
  });

  it("gives a program to someone who asked for a program, even when ready", () => {
    const offer = pickOffer({ occupation: "entrepreneur", commitment: "all-in", "help-type": "program" });
    expect(offer.kind).toBe("program");
    expect(offer.program?.slug).toBe("leader-performance-program");
  });

  it("gives a program to someone who is still thinking", () => {
    expect(pickOffer({ occupation: "professional", commitment: "thinking", "help-type": "group" })).toMatchObject({ kind: "program" });
    expect(pickOffer({ occupation: "professional", commitment: "thinking" }).program?.slug).toBe("the-corporate-athlete");
  });

  it("names only programs that exist", () => {
    const slugs = new Set(PROGRAMS.map(p => p.slug));
    for (const slug of Object.values(SPORT_PROGRAM)) expect(slugs.has(slug)).toBe(true);
    for (const goal of ["strength", "performance"]) expect(matchProgram({ occupation: "athlete", sport: "water-polo", "primary-goal": goal })).toBeDefined();
    expect(matchProgram({ occupation: "executive" })).toBeDefined();
    expect(matchProgram({ occupation: "other" })).toBeDefined();
  });
});

describe("the sport question", () => {
  const sport = QUESTIONS.find(q => q.id === "sport")!;

  it("is asked of athletes only and carries no score", () => {
    expect(sport).toBeDefined();
    expect(isQuestionShown(sport, { occupation: "athlete" })).toBe(true);
    expect(isQuestionShown(sport, { occupation: "executive" })).toBe(false);
    expect(sport.options?.every(o => (o as { score?: number }).score === undefined)).toBe(true);
  });

  it("does not change the number of questions everyone is asked", () => {
    expect(BASE_QUESTION_COUNT).toBe(23);
  });

  it("has a program or the library behind every answer", () => {
    for (const option of sport.options ?? []) {
      const offer = pickOffer({ occupation: "athlete", sport: option.value, "primary-goal": "strength" });
      expect(["program", "library"]).toContain(offer.kind);
    }
  });
});
