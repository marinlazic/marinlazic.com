import { describe, expect, it } from "vitest";
import { COACHING_PLAN, COACHING_RATES, COACHING_TIMELINE, coachingRate, intakeLines, intakeSchema } from "../shared/coaching";
import { OFFERS } from "../client/src/data/pricing";

describe("1:1 online coaching", () => {
  it("charges the same as the pricing page", () => {
    const row = OFFERS.find(o => o.id === "coaching")!;
    expect(COACHING_PLAN.priceInCents).toBe(row.amount! * 100);
    expect(COACHING_PLAN.currency).toBe("aud");
  });

  it("never offers a call", () => {
    const words = [COACHING_PLAN.description, ...COACHING_TIMELINE.map(s => s.what)].join(" ").toLowerCase();
    expect(words).not.toMatch(/\bcall\b|zoom|video chat|meeting/);
  });

  it("says it is online", () => {
    expect(COACHING_PLAN.name.toLowerCase()).toContain("online");
    expect(COACHING_PLAN.description.toLowerCase()).toContain("online only");
  });

  const good = {
    token: "x".repeat(20),
    name: "Test Person",
    location: "Amsterdam, Netherlands",
    sport: "Water polo, goalkeeper",
    goal: "Hip range and a faster block",
    daysPerWeek: 3,
    sessionLength: "60 min",
    trainWhere: ["Full gym", "Pool"],
    doctorLimit: false,
    wearable: "WHOOP",
    appEmail: "test@example.com",
    whatsapp: "+61 400 000 000",
  };

  it("accepts a complete form and lists every answer", () => {
    const parsed = intakeSchema.parse(good);
    const { token: _t, ...intake } = parsed;
    const lines = intakeLines(intake);
    expect(lines.find(([k]) => k === "Trains at")?.[1]).toBe("Full gym, Pool");
    expect(lines.find(([k]) => k === "Injuries or pain now")?.[1]).toBe("None");
    expect(lines.find(([k]) => k === "WhatsApp")?.[1]).toBe("+61 400 000 000");
  });

  it("needs a WhatsApp number, because that is how coaching runs", () => {
    expect(intakeSchema.safeParse({ ...good, whatsapp: "" }).success).toBe(false);
  });

  it("rejects a form without a goal or a place to train", () => {
    expect(intakeSchema.safeParse({ ...good, goal: " " }).success).toBe(false);
    expect(intakeSchema.safeParse({ ...good, trainWhere: [] }).success).toBe(false);
  });
});

describe("coaching rates", () => {
  it("keeps the standard rate equal to the pricing page and water polo at A$525", () => {
    expect(COACHING_RATES.standard.priceInCents).toBe(COACHING_PLAN.priceInCents);
    expect(COACHING_RATES["water-polo"].priceInCents).toBe(52500);
    expect(COACHING_RATES["water-polo"].name.toLowerCase()).toContain("online");
  });
  it("treats any unknown ?for= value as the standard rate", () => {
    expect(coachingRate("water-polo")).toBe("water-polo");
    expect(coachingRate("cheap")).toBe("standard");
    expect(coachingRate(null)).toBe("standard");
  });
});
