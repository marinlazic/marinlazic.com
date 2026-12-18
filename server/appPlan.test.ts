import { describe, expect, it, vi, beforeEach } from "vitest";
import { APP_OPEN, APP_PLAN, APP_PROGRAM_CHOICES, APP_STEPS, PICK_FOR_ME, appIntakeLines, appIntakeSchema, appProgramName } from "../shared/appPlan";
import { OFFERS } from "../client/src/data/pricing";
import { PROGRAMS } from "../shared/programs";
import { getPageMeta } from "../client/src/data/siteMetadata";

describe("Programs in the app", () => {
  it("charges the same as the pricing page", () => {
    const row = OFFERS.find(o => o.id === "app")!;
    expect(APP_PLAN.priceInCents).toBe(row.amount! * 100);
    expect(APP_PLAN.currency).toBe("aud");
    expect(Boolean(row.opening)).toBe(!APP_OPEN);
  });

  it("never offers a call", () => {
    const words = [APP_PLAN.description, ...APP_STEPS.map(s => s.what)].join(" ").toLowerCase();
    expect(words).not.toMatch(/\bcall\b|zoom|video chat|meeting/);
  });

  it("offers every program plus pick for me", () => {
    expect(APP_PROGRAM_CHOICES.length).toBe(PROGRAMS.length + 1);
    expect(APP_PROGRAM_CHOICES.at(-1)!.slug).toBe(PICK_FOR_ME);
    expect(appProgramName(PROGRAMS[0].slug)).toBe(PROGRAMS[0].name);
  });

  const good = {
    token: "x".repeat(20),
    name: "Test Person",
    program: PROGRAMS[0].slug,
    appEmail: "test@example.com",
    phone: "iPhone",
    daysPerWeek: 3,
    trainWhere: ["Full gym"],
  };

  it("accepts a complete form and lists every answer", () => {
    const { token: _t, ...intake } = appIntakeSchema.parse(good);
    const lines = appIntakeLines(intake);
    expect(lines.find(([k]) => k === "Program")?.[1]).toBe(PROGRAMS[0].name);
    expect(lines.find(([k]) => k === "Injuries")?.[1]).toBe("None");
  });

  it("rejects a form without a program, phone or place to train", () => {
    expect(appIntakeSchema.safeParse({ ...good, program: "" }).success).toBe(false);
    expect(appIntakeSchema.safeParse({ ...good, phone: "Nokia" }).success).toBe(false);
    expect(appIntakeSchema.safeParse({ ...good, trainWhere: [] }).success).toBe(false);
  });

  it("serves the start and welcome pages, not indexed", () => {
    for (const p of ["/app/start", "/app/welcome"]) {
      const m = getPageMeta(p);
      expect(m.notFound).toBeFalsy();
      expect(m.noindex).toBe(true);
      expect(m.title).toBe("Programs in the app | Marin Lazic");
    }
  });
});

const appMocks = vi.hoisted(() => ({
  isAppSession: vi.fn((s: any) => s?.metadata?.plan === "app"),
  handleAppCheckout: vi.fn(async () => null),
  handleAppSubscriptionChanged: vi.fn(async () => false),
  verifyAppToken: vi.fn(async (t: string) => (t === "good" ? "a@b.co" : null)),
  getAppMemberByEmail: vi.fn(async () => ({ email: "a@b.co", name: "A", setupAt: null, intake: { appEmail: "a@b.co" } })),
  markAppSetupDone: vi.fn(async () => ({ member: { email: "a@b.co" }, already: false })),
}));
vi.mock("./appPlan", async orig => ({ ...(await orig<typeof import("./appPlan")>()), ...appMocks }));
const coachingMocks = vi.hoisted(() => ({ handleCoachingCheckout: vi.fn(async () => null) }));
vi.mock("./coaching", async orig => ({ ...(await orig<typeof import("./coaching")>()), ...coachingMocks }));
const memberMocks = vi.hoisted(() => ({ handleSubscriptionCheckout: vi.fn(async () => null), handleSubscriptionChanged: vi.fn(async () => false) }));
vi.mock("./members", async orig => ({ ...(await orig<typeof import("./members")>()), ...memberMocks }));
vi.mock("./gifts", async orig => ({ ...(await orig<typeof import("./gifts")>()), markGiftRedeemedFromSession: vi.fn(async () => {}) }));

describe("Stripe webhook routing", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sends an app checkout to the app flow only", async () => {
    const { handleCheckoutCompleted } = await import("./stripeWebhook");
    await handleCheckoutCompleted({ id: "cs_1", mode: "subscription", metadata: { plan: "app" } });
    expect(appMocks.handleAppCheckout).toHaveBeenCalledTimes(1);
    expect(coachingMocks.handleCoachingCheckout).not.toHaveBeenCalled();
    expect(memberMocks.handleSubscriptionCheckout).not.toHaveBeenCalled();
  });

  it("keeps Basic on the member flow", async () => {
    const { handleCheckoutCompleted } = await import("./stripeWebhook");
    await handleCheckoutCompleted({ id: "cs_2", mode: "subscription", metadata: { plan: "basic" } });
    expect(appMocks.handleAppCheckout).not.toHaveBeenCalled();
    expect(memberMocks.handleSubscriptionCheckout).toHaveBeenCalledTimes(1);
  });
});

describe("Marin's invite sent link", () => {
  beforeEach(() => vi.clearAllMocks());

  async function server() {
    const express = (await import("express")).default;
    const { registerAppPlanRoutes } = await import("./appPlanRouter");
    const app = express();
    app.use(express.urlencoded({ extended: true }));
    registerAppPlanRoutes(app);
    return new Promise<{ url: string; close: () => void }>(resolve => {
      const srv = app.listen(0, () => {
        const port = (srv.address() as any).port;
        resolve({ url: `http://127.0.0.1:${port}`, close: () => srv.close() });
      });
    });
  }

  it("only shows a button on open, so a mail scanner cannot mark it done", async () => {
    const s = await server();
    try {
      const res = await fetch(`${s.url}/app/setup-done?t=good`);
      expect(res.status).toBe(200);
      expect(await res.text()).toContain("Yes, invite sent");
      expect(appMocks.markAppSetupDone).not.toHaveBeenCalled();
      const post = await fetch(`${s.url}/app/setup-done`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "t=good&bridgeLink=" + encodeURIComponent("https://app.bridgeathletic.com/invite/abc") });
      expect(post.status).toBe(200);
      expect(appMocks.markAppSetupDone).toHaveBeenCalledWith("a@b.co", "https://app.bridgeathletic.com/invite/abc");
    } finally {
      s.close();
    }
  });

  it("asks for the Bridge invite link before marking it done", async () => {
    const s = await server();
    try {
      for (const link of ["", "not a link", "http://plain.example.com/x", "javascript:alert(1)"]) {
        const post = await fetch(`${s.url}/app/setup-done`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "t=good&bridgeLink=" + encodeURIComponent(link) });
        expect(post.status).toBe(400);
      }
      expect(appMocks.markAppSetupDone).not.toHaveBeenCalled();
    } finally {
      s.close();
    }
  });

  it("refuses a bad link", async () => {
    const s = await server();
    try {
      const post = await fetch(`${s.url}/app/setup-done`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "t=bad" });
      expect(post.status).toBe(400);
      expect(appMocks.markAppSetupDone).not.toHaveBeenCalled();
    } finally {
      s.close();
    }
  });
});

describe("No repeat questions after the assessment", () => {
  it("fills program, goal, days and injuries from assessment answers", async () => {
    const { prefillFromAssessment } = await import("../shared/appPlan");
    const r = prefillFromAssessment(
      { occupation: "athlete", sport: "golf", "primary-goal": "strength", "training-frequency": "4-5", "current-injuries": "none" },
      "Sam Taylor",
      "2026-12-11T10:00:00Z",
    );
    expect(r.date).toBe("2026-12-11");
    expect(r.prefill).toMatchObject({ name: "Sam Taylor", program: "strength-for-golfers", goal: "Build strength and muscle", daysPerWeek: 4, injuries: "" });
    expect(r.lines.map(([k]) => k)).toContain("Program that fits your answers");
  });

  it("leaves out what the assessment did not answer", async () => {
    const { prefillFromAssessment } = await import("../shared/appPlan");
    const r = prefillFromAssessment({ occupation: "athlete", sport: "other" }, null, new Date());
    expect(r.prefill.program).toBeUndefined();
    expect(r.prefill.daysPerWeek).toBeUndefined();
  });
});
