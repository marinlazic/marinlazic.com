// The A$249 rewrite against a real Postgres: checkout, payment, answers.
// Skipped when DATABASE_URL is not set. Stripe, email and Kit are not called.
import { eq, like } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_TEXT, parseProgramText } from "../shared/programCheck";

const mocks = vi.hoisted(() => ({ notify: vi.fn(async (_: { title: string; content: string }) => true), email: vi.fn(async () => true), kit: vi.fn(), create: vi.fn(), session: vi.fn() }));
vi.mock("./_core/notification", async o => ({ ...(await o<object>()), notifyOwner: mocks.notify }));
vi.mock("./email", async o => ({ ...(await o<object>()), sendRewritePaidEmail: mocks.email, sendProgramReportEmail: vi.fn(async () => true) }));
vi.mock("./kit", async o => ({ ...(await o<object>()), kitOnPurchase: mocks.kit, kitOnProgramCheckStart: vi.fn(), kitOnProgramReport: vi.fn(), kitOnProgramRewrite: vi.fn() }));
vi.mock("./stripe", async o => ({ ...(await o<object>()), createRewriteCheckout: mocks.create, retrieveCheckoutSession: mocks.session }));

describe.skipIf(!process.env.DATABASE_URL)("program rewrite against the database", () => {
  beforeEach(() => vi.clearAllMocks());

  async function buyer() {
    const { programCheckRouter } = await import("./programCheckRouter");
    const { getDb } = await import("./db");
    const { programChecks, leads } = await import("../drizzle/schema");
    const api = programCheckRouter.createCaller({ req: { ip: "1", headers: {} }, res: {} } as any);
    const { token } = await api.start({ email: `buyer-${Math.random().toString(36).slice(2)}@rewrite-check.com`, firstName: "Sam" });
    await api.report({ token, goal: "strength", harder: "same", program: parseProgramText(SAMPLE_TEXT) as any });
    const db = (await getDb())!;
    const row = async () => (await db.select().from(programChecks).where(eq(programChecks.token, token)))[0];
    const lead = async () => (await db.select().from(leads).where(eq(leads.id, (await row()).leadId!)))[0];
    const { id } = await row();
    mocks.notify.mockClear();
    return { api, token, row, lead, paid: { id: `cs_live_${token.slice(0, 8).replace(/\W/g, "x")}`, mode: "payment", payment_status: "paid", amount_total: 24900, currency: "aud", payment_intent: "pi_1", metadata: { kind: "program-rewrite", product_id: "program-rewrite", check_id: String(id) } } };
  }

  it("sends the person to checkout and tells Marin, even when Stripe is down", async () => {
    const b = await buyer();
    mocks.create.mockResolvedValueOnce({ url: "https://checkout.stripe.com/x" });
    expect(await b.api.want({ token: b.token })).toEqual({ paid: false, url: "https://checkout.stripe.com/x" });
    expect(mocks.notify.mock.calls[0][0].title).toContain("Wants a program rewrite: Sam");
    mocks.create.mockRejectedValueOnce(new Error("down"));
    expect(await b.api.want({ token: b.token })).toEqual({ paid: false, url: null });
    expect(mocks.notify).toHaveBeenCalledTimes(1);
  });

  it("records one payment when the webhook and the page both arrive", async () => {
    const b = await buyer();
    const { handleCheckoutCompleted } = await import("./stripeWebhook");
    mocks.session.mockResolvedValue(b.paid);
    const [, back] = await Promise.all([handleCheckoutCompleted(b.paid), b.api.paid({ token: b.token, sessionId: b.paid.id })]);
    expect(back).toEqual({ paid: true });
    expect(mocks.email).toHaveBeenCalledTimes(1);
    expect(mocks.kit).toHaveBeenCalledTimes(1);
    expect(mocks.notify).toHaveBeenCalledTimes(1);
    const alert = mocks.notify.mock.calls[0][0];
    expect(alert.title).toBe("PAID $249.00 AUD: program rewrite for Sam");
    for (const t of ["Their week:", "Bench press", "/program-check/"]) expect(alert.content).toContain(t);
    expect(await b.lead()).toMatchObject({ status: "converted", amountCents: 24900, product: "program-rewrite" });
    expect(await b.api.want({ token: b.token })).toEqual({ paid: true, url: null });
    expect(await b.api.get({ token: b.token })).toMatchObject({ paid: true, answered: false });
  });

  it("does not accept an unpaid checkout or one for another report", async () => {
    const b = await buyer();
    mocks.session.mockResolvedValueOnce({ ...b.paid, payment_status: "unpaid" });
    expect(await b.api.paid({ token: b.token, sessionId: "cs_1" })).toEqual({ paid: false });
    mocks.session.mockResolvedValueOnce({ ...b.paid, metadata: { ...b.paid.metadata, check_id: "999999" } });
    expect(await b.api.paid({ token: b.token, sessionId: "cs_1" })).toEqual({ paid: false });
    expect((await b.row()).paidAt).toBeNull();
    await expect(b.api.answers({ token: b.token, answers: {} })).rejects.toThrow("after payment");
  });

  it("warns Marin about a second payment", async () => {
    const b = await buyer();
    const { handleRewriteCheckout } = await import("./programRewrite");
    await handleRewriteCheckout(b.paid);
    await handleRewriteCheckout({ ...b.paid, id: "cs_live_second" });
    expect(mocks.notify.mock.calls.at(-1)![0].content).toContain("paid twice");
    expect(mocks.email).toHaveBeenCalledTimes(1);
  });

  it("marks the first ten people for Marin, then takes the line off", async () => {
    const { getDb } = await import("./db");
    const { programChecks } = await import("../drizzle/schema");
    await (await getDb())!.update(programChecks).set({ emailedAt: null }).where(like(programChecks.email, "%@rewrite-check.com"));
    const { programCheckRouter } = await import("./programCheckRouter");
    const api = programCheckRouter.createCaller({ req: { ip: "2", headers: {} }, res: {} } as any);
    const send = async (email: string) => {
      const { token } = await api.start({ email });
      await api.report({ token, goal: "strength", harder: "same", program: parseProgramText(SAMPLE_TEXT) as any });
      return mocks.notify.mock.calls.at(-1)?.[0].title ?? "";
    };
    await send("marin+smoke@marinlazic.coach");
    await send("marin@marinlazic.coach");
    for (let n = 1; n <= 10; n++) {
      expect(await api.audits()).toEqual({ open: true });
      expect(await send(`first${n}@rewrite-check.com`)).toMatch(`Audit ${n} of 10, have a look`);
    }
    expect(await api.audits()).toEqual({ open: false });
    expect(await send("eleventh@rewrite-check.com")).toMatch(/^Program check:/);
    expect(await send("first3@rewrite-check.com")).toMatch("Audit 3 of 10, have a look");
  }, 30_000);

  it("sends the answers to Marin", async () => {
    const b = await buyer();
    const { handleRewriteCheckout } = await import("./programRewrite");
    await handleRewriteCheckout(b.paid);
    await b.api.answers({ token: b.token, answers: { days: "3", pain: "Left knee", junk: "x" } });
    const alert = mocks.notify.mock.calls.at(-1)![0];
    expect(alert.title).toBe("Ready to write: Sam answered your questions");
    expect(alert.content).toContain("Left knee");
    expect(alert.content).not.toContain("junk");
    expect(await b.api.get({ token: b.token })).toMatchObject({ answered: true });
  });
});
