import { describe, expect, it, beforeAll } from "vitest";
import { BASIC_OPEN, BASIC_PLAN, statusGivesAccess } from "../shared/membership";
import { OFFERS } from "../client/src/data/pricing";
import { snapshotSubscription } from "./stripe";

beforeAll(() => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-for-member-tokens-0123456789";
});

describe("Basic plan", () => {
  it("charges the price the pricing page shows", () => {
    const basic = OFFERS.find(o => o.id === "basic")!;
    expect(BASIC_PLAN.priceInCents).toBe(basic.amount! * 100);
    expect(BASIC_PLAN.yearlyPriceInCents).toBe(basic.yearly!.amount * 100);
    expect(BASIC_PLAN.currency).toBe("aud");
    // A year is 12 months for the price of 10.
    expect(BASIC_PLAN.yearlyPriceInCents).toBe(BASIC_PLAN.priceInCents * 10);
  });

  it("is marked as opening on the pricing page until it is open", () => {
    const basic = OFFERS.find(o => o.id === "basic")!;
    expect(Boolean(basic.opening)).toBe(!BASIC_OPEN);
  });
});

describe("access by subscription status", () => {
  it("opens the library while paid, on trial or while Stripe retries a card", () => {
    expect(statusGivesAccess("active")).toBe(true);
    expect(statusGivesAccess("trialing")).toBe(true);
    expect(statusGivesAccess("past_due")).toBe(true);
  });
  it("closes it once cancelled, unpaid or never completed", () => {
    for (const s of ["canceled", "unpaid", "incomplete", "incomplete_expired", "paused", "", null, undefined]) {
      expect(statusGivesAccess(s as any)).toBe(false);
    }
  });
});

describe("reading a Stripe subscription", () => {
  it("takes the period end from the subscription", () => {
    const snap = snapshotSubscription({ id: "sub_1", customer: "cus_1", status: "active", current_period_end: 1800000000, cancel_at_period_end: false });
    expect(snap).toEqual({ id: "sub_1", customerId: "cus_1", status: "active", currentPeriodEnd: new Date(1800000000 * 1000), cancelAtPeriodEnd: false });
  });
  it("takes the period end from the item on newer Stripe versions", () => {
    const snap = snapshotSubscription({ id: "sub_2", customer: { id: "cus_2" }, status: "active", cancel_at_period_end: true, items: { data: [{ current_period_end: 1800000500 }] } });
    expect(snap.customerId).toBe("cus_2");
    expect(snap.currentPeriodEnd).toEqual(new Date(1800000500 * 1000));
    expect(snap.cancelAtPeriodEnd).toBe(true);
  });
});

describe("member tokens", () => {
  it("round trips an email and lower cases it", async () => {
    const { signMemberToken, verifyMemberToken } = await import("./members");
    const token = await signMemberToken("  Person@Example.com ", "member-session", 60_000);
    expect(await verifyMemberToken(token, "member-session")).toBe("person@example.com");
  });
  it("does not accept a sign in link as a session, or the reverse", async () => {
    const { signMemberToken, verifyMemberToken } = await import("./members");
    const link = await signMemberToken("a@b.co", "member-login", 60_000);
    const session = await signMemberToken("a@b.co", "member-session", 60_000);
    expect(await verifyMemberToken(link, "member-session")).toBeNull();
    expect(await verifyMemberToken(session, "member-login")).toBeNull();
  });
  it("rejects an expired or altered token", async () => {
    const { signMemberToken, verifyMemberToken } = await import("./members");
    const old = await signMemberToken("a@b.co", "member-login", -60_000);
    expect(await verifyMemberToken(old, "member-login")).toBeNull();
    const good = await signMemberToken("a@b.co", "member-login", 60_000);
    expect(await verifyMemberToken(good.slice(0, -3) + "abc", "member-login")).toBeNull();
    expect(await verifyMemberToken("", "member-login")).toBeNull();
  });
});

describe("member API guards", () => {
  it("refuses a checkout from the public while the plan is closed", async () => {
    if (BASIC_OPEN) return;
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller({ req: { headers: {} } as any, res: {} as any, user: null });
    await expect(caller.members.checkout()).rejects.toThrow(/not open/i);
    const plan = await caller.members.plan();
    expect(plan.canBuy).toBe(false);
    expect(plan.priceInCents).toBe(3900);
    expect(plan.yearlyPriceInCents).toBe(39000);
  });
  it("answers the same for any email on a sign in link request", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller({ req: { headers: {}, ip: "1.2.3.4" } as any, res: {} as any, user: null });
    expect(await caller.members.requestLink({ email: "nobody@example.com" })).toEqual({ ok: true });
  });
  it("returns no member without a cookie", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller({ req: { headers: {} } as any, res: {} as any, user: null });
    expect(await caller.members.me()).toBeNull();
  });
});

describe("14 day money-back guarantee", () => {
  it("runs for 14 days from joining, once, and only while active", async () => {
    const { guaranteeEndsAt } = await import("../shared/membership");
    const day = 24 * 3600 * 1000;
    expect(guaranteeEndsAt({ createdAt: new Date(Date.now() - 3 * day), status: "active" })).not.toBeNull();
    expect(guaranteeEndsAt({ createdAt: new Date(Date.now() - 15 * day), status: "active" })).toBeNull();
    expect(guaranteeEndsAt({ createdAt: new Date(), status: "active", refundedAt: new Date() })).toBeNull();
    expect(guaranteeEndsAt({ createdAt: new Date(), status: "canceled" })).toBeNull();
  });
});
