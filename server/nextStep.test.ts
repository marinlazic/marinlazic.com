import { describe, expect, it } from "vitest";
import { destination, firstQuestion, isNextChoice, nextStepUrl } from "./nextStep";

describe("next step after the assessment", () => {
  it("writes question 1 from the answers", () => {
    expect(firstQuestion({ occupation: "executive", "training-frequency": "2" })).toBe(
      "You told me you're a CEO or founder training 2 days a week. What do you train for, and what does a normal week look like?",
    );
    expect(firstQuestion({})).toBe("What do you train for, and what does a normal week look like?");
  });

  it("sends each choice to the right place", () => {
    expect(destination("coaching", "a@b.co")).toBe("https://www.marinlazic.com/coaching/start?email=a%40b.co");
    expect(destination("basic", "a@b.co")).toBe("https://www.marinlazic.com/pricing#basic");
    expect(destination("question", "")).toMatch(/^mailto:/);
  });

  it("only knows three choices", () => {
    expect(isNextChoice("coaching")).toBe(true);
    expect(isNextChoice("call")).toBe(false);
    expect(nextStepUrl("basic")).toBe("https://www.marinlazic.com/pricing#basic");
  });
});
