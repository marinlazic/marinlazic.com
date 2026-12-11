// The member flow against a real Postgres. Skipped when DATABASE_URL is not
// set, like the other database tests. Stripe is not called: the checkout
// session below carries its subscription inline.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

const EMAIL = "marin+smoke@marinlazic.coach";
const future = Math.floor(Date.now() / 1000) + 20 * 24 * 3600;
const session = (subId: string, status = "active") => ({
  id: `cs_test_${subId}`,
  mode: "subscription",
  status: "complete",
  payment_status: "paid",
  amount_total: 3900,
  currency: "aud",
  customer_details: { email: "Marin+Smoke@marinlazic.coach", name: "Smoke Test" },
  metadata: {},
  subscription: { id: subId, customer: "cus_test_1", status, current_period_end: future, cancel_at_period_end: false },
});

describe.skipIf(!process.env.DATABASE_URL)("members against the database", () => {
  let server: Server;
  let base = "";
  let cookie = "";

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-for-member-tokens-0123456789";
    const { getDb } = await import("./db");
    const { members } = await import("../drizzle/schema");
    const { eq } = await import("drizzle-orm");
    const db = await getDb();
    await db!.delete(members).where(eq(members.email, EMAIL));
    const { registerMemberRoutes } = await import("./members");
    const app = express();
    registerMemberRoutes(app);
    (await import("./memberPrograms")).registerProgramRoutes(app);
    server = app.listen(0);
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    server?.close();
    const { getDb } = await import("./db");
    const { members } = await import("../drizzle/schema");
    const { eq } = await import("drizzle-orm");
    const db = await getDb();
    await db!.delete(members).where(eq(members.email, EMAIL));
  });

  it("creates one member from a paid checkout, once", async () => {
    const { handleSubscriptionCheckout, getMemberByEmail } = await import("./members");
    const first = await handleSubscriptionCheckout(session("sub_test_1"));
    expect(first?.email).toBe(EMAIL);
    expect(first?.status).toBe("active");
    expect(first?.stripeSubscriptionId).toBe("sub_test_1");
    const again = await handleSubscriptionCheckout(session("sub_test_1"));
    expect(again?.id).toBe(first?.id);
    expect((await getMemberByEmail(EMAIL))?.currentPeriodEnd?.getTime()).toBe(future * 1000);
  });

  it("signs in from the emailed link and sets the member cookie", async () => {
    const { loginUrlFor } = await import("./members");
    const url = new URL(await loginUrlFor(EMAIL));
    const res = await fetch(`${base}${url.pathname}${url.search}`, { redirect: "manual" });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/members");
    cookie = (res.headers.get("set-cookie") || "").split(";")[0];
    expect(cookie.startsWith("ml_member=")).toBe(true);
    const bad = await fetch(`${base}/api/members/login?token=nope`, { redirect: "manual" });
    expect(bad.headers.get("location")).toBe("/members?link=expired");
  });

  it("shows the goals form, then builds a program from the answers", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller({ req: { headers: { cookie } } as any, res: {} as any, user: null });
    const me = await caller.members.me();
    expect(me?.email).toBe(EMAIL);
    expect(me?.access).toBe(true);
    expect(me?.programs?.current).toBeNull();
    const built = await caller.members.saveGoals({ goal: "strength", level: "some", equipment: "gym", days: 3, limits: [], sport: "", notes: "" });
    expect(built.current?.block).toBe(1);
    expect(built.current?.days).toHaveLength(3);
    // Changing answers rebuilds the same block.
    const again = await caller.members.saveGoals({ goal: "muscle", level: "some", equipment: "gym", days: 4, limits: [], sport: "", notes: "" });
    expect(again.current?.block).toBe(1);
    expect(again.current?.days).toHaveLength(4);
    expect(again.earlier).toHaveLength(0);
    // The tracker: tick a set, read it back, untick it, finish the session.
    const pid = again.current!.id;
    await caller.members.logSet({ programId: pid, week: 1, day: 0, code: "A1", setIndex: 0, kg: 80, reps: 5, doneOn: "2026-12-11", done: true });
    await caller.members.logSet({ programId: pid, week: 1, day: 0, code: "A1", setIndex: 0, kg: 82.5, reps: 5, doneOn: "2026-12-11", done: true });
    await caller.members.logSet({ programId: pid, week: 1, day: 0, code: "B1", setIndex: 1, kg: 20, reps: 10, doneOn: "2026-12-11", done: true });
    await caller.members.logSet({ programId: pid, week: 1, day: 0, code: "B1", setIndex: 1, kg: null, reps: null, doneOn: "2026-12-11", done: false });
    await caller.members.finishSession({ programId: pid, week: 1, day: 0, sleep: 4, energy: 3, soreness: 2, finishedOn: "2026-12-11" });
    const logs = await caller.members.logs({ programId: pid });
    expect(logs.sets).toEqual([{ week: 1, day: 0, code: "A1", setIndex: 0, kg: 82.5, reps: 5, doneOn: "2026-12-11" }]);
    expect(logs.sessions[0]).toMatchObject({ week: 1, day: 0, sleep: 4, energy: 3, soreness: 2 });
    // The coach dashboard sees the same logs.
    const { coachOverview, coachMember } = await import("./memberCoach");
    const row = (await coachOverview()).find(r => r.email === EMAIL)!;
    expect(row.program?.id).toBe(pid);
    expect(row.summary).toMatchObject({ sessionsDone: 1, setsLogged: 1, lastLogOn: "2026-12-11" });
    const detail = await coachMember(row.id);
    expect(detail?.sets).toHaveLength(1);
    expect(detail?.sessions[0]).toMatchObject({ sleep: 4, energy: 3, soreness: 2 });
    // Someone else's program is not theirs to write.
    await expect(caller.members.logSet({ programId: pid + 999, week: 1, day: 0, code: "A1", setIndex: 0, kg: 1, reps: 1, doneOn: "2026-12-11", done: true })).rejects.toThrow();
    // Only the owner gets the PDF.
    const anon = await fetch(`${base}/api/members/program/${again.current!.id}/pdf`, { redirect: "manual" });
    expect(anon.status).toBe(302);
  });

  it("guards the PDF download", async () => {
    const { PROGRAMS } = await import("../shared/programs");
    const slug = PROGRAMS[0].slug;
    const anon = await fetch(`${base}/api/members/programs/${slug}/pdf`, { redirect: "manual" });
    expect(anon.status).toBe(302);
    const member = await fetch(`${base}/api/members/programs/${slug}/pdf`, { redirect: "manual", headers: { cookie } });
    // Signed in and paid, so it gets past the guard. No file storage in tests, so the file itself is missing.
    expect(member.status).toBe(404);
    const unknown = await fetch(`${base}/api/members/programs/not-a-program/pdf`, { redirect: "manual", headers: { cookie } });
    expect(unknown.status).toBe(404);
  });

  it("refuses a PDF upload from anyone but the admin", async () => {
    const { PROGRAMS } = await import("../shared/programs");
    const res = await fetch(`${base}/api/admin/program-pdf/${PROGRAMS[0].slug}`, {
      method: "POST",
      headers: { "content-type": "application/pdf", cookie },
      body: Buffer.from("%PDF-1.7 test"),
    });
    expect(res.status).toBe(403);
  });

  it("closes the library when Stripe says the subscription ended", async () => {
    const { handleSubscriptionChanged, getMemberByEmail } = await import("./members");
    const { PROGRAMS } = await import("../shared/programs");
    await handleSubscriptionChanged({ id: "sub_test_1", customer: "cus_test_1", status: "canceled", current_period_end: future, cancel_at_period_end: false });
    expect((await getMemberByEmail(EMAIL))?.status).toBe("canceled");
    const res = await fetch(`${base}/api/members/programs/${PROGRAMS[0].slug}/pdf`, { redirect: "manual", headers: { cookie } });
    expect(res.status).toBe(302);
    const { appRouter } = await import("./routers");
    const me = await appRouter.createCaller({ req: { headers: { cookie } } as any, res: {} as any, user: null }).members.me();
    expect(me?.access).toBe(false);
    expect(me?.programs).toBeNull();
  });

  it("opens it again when the same person subscribes again", async () => {
    const { handleSubscriptionCheckout } = await import("./members");
    const back = await handleSubscriptionCheckout(session("sub_test_2"));
    expect(back?.status).toBe("active");
    expect(back?.stripeSubscriptionId).toBe("sub_test_2");
  });

  it("sends weekly emails, then the block report and a next block with kg from the logs", async () => {
    const { runMemberProgramCycle, programsForMember } = await import("./memberPrograms");
    const { getMemberByEmail } = await import("./members");
    const member = (await getMemberByEmail(EMAIL))!;
    const [block1] = await programsForMember(member.id);
    const day = 86400000;
    const at = (n: number) => new Date(block1.createdAt.getTime() + n * day + 3600000);

    await runMemberProgramCycle(at(3));
    expect((await programsForMember(member.id))[0].weeklySent).toBe(0);
    await runMemberProgramCycle(at(8));
    expect((await programsForMember(member.id))[0].weeklySent).toBe(1);
    await runMemberProgramCycle(at(9));
    expect((await programsForMember(member.id))[0].weeklySent).toBe(1);
    await runMemberProgramCycle(at(15));
    expect((await programsForMember(member.id))[0].weeklySent).toBe(2);

    await runMemberProgramCycle(at(29));
    const after = await programsForMember(member.id);
    expect(after).toHaveLength(2);
    expect(after[0].block).toBe(block1.block + 1);
    expect(after[1].reportSentAt).not.toBeNull();
    // A second run the same day builds nothing more.
    await runMemberProgramCycle(at(29));
    expect(await programsForMember(member.id)).toHaveLength(2);
  });
});
