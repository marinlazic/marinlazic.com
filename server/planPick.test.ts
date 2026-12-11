import { describe, expect, it } from "vitest";
import { bestFit, withPlanTag } from "../shared/planPick";

describe("Which fits you?", () => {
  it("picks the best fit from the answers", () => {
    expect(bestFit({ "help-type": "one-to-one" })).toBe("coaching");
    expect(bestFit({ "help-type": "program" })).toBe("basic");
    expect(bestFit({ "help-type": "group" })).toBe("app");
    expect(bestFit({ "help-type": "unsure", commitment: "all-in", occupation: "executive" })).toBe("coaching");
    expect(bestFit({ "help-type": "unsure", commitment: "curious", occupation: "executive" })).toBe("basic");
    expect(bestFit({})).toBe("basic");
  });

  it("keeps one plan tag per lead", () => {
    expect(withPlanTag(null, "basic")).toEqual(["plan:basic"]);
    expect(withPlanTag(["hot", "plan:basic"], "coaching")).toEqual(["hot", "plan:coaching"]);
  });
});

describe.skipIf(!process.env.DATABASE_URL)("pick saved on the lead", () => {
  it("saves the pick on the latest lead with a note, and ignores a bad token", async () => {
    const { appRouter } = await import("./routers");
    const { getDb, createLead, createAssessmentReport } = await import("./db");
    const { leads, leadNotes, assessmentReports } = await import("../drizzle/schema");
    const { eq } = await import("drizzle-orm");
    const db = (await getDb())!;
    const email = "marin+pick@marinlazic.coach";
    await db.delete(leads).where(eq(leads.email, email));
    await db.delete(assessmentReports).where(eq(assessmentReports.email, email));
    const leadId = (await createLead({ email, name: "Pick Test", source: "assessment" }))!;
    const token = "tok_pick_test_0123456789";
    await createAssessmentReport({ token, email, name: "Pick Test", answers: { "help-type": "unsure" }, scores: { overallPct: 61 }, analysis: "", expiresAt: new Date(Date.now() + 86400000) } as never);
    const caller = appRouter.createCaller({ req: { ip: "1.1.1.1", headers: {} }, res: {}, user: null } as never);

    expect(await caller.assessment.pickPlan({ reportToken: "tok_wrong_0123456789", plan: "basic" })).toEqual({ ok: false });
    await caller.assessment.pickPlan({ reportToken: token, plan: "basic" });
    await caller.assessment.pickPlan({ reportToken: token, plan: "coaching" });
    const [lead] = await db.select().from(leads).where(eq(leads.id, leadId));
    expect(lead.tags).toEqual(["plan:coaching"]);
    const notes = await db.select().from(leadNotes).where(eq(leadNotes.leadId, leadId));
    expect(notes.map(n => n.body)).toContain("Picked on the results page: 1:1 coaching, $1,500 a month");

    await db.delete(leads).where(eq(leads.id, leadId));
    await db.delete(assessmentReports).where(eq(assessmentReports.email, email));
  });
});
