import { describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { GIFTS, GIFT_PROGRAMS, giftExpiry, giftPriceInCents, giftWelcomeAt, isChristmasInSydney, makeGiftCode, normaliseGiftCode } from "../shared/gifts";
import { OFFERS } from "../client/src/data/pricing";
import { buildVoucherHtml } from "./giftPdf";

describe("gift vouchers", () => {
  it("costs what the real thing costs", () => {
    const basic = OFFERS.find(o => o.id === "basic")!;
    const coaching = OFFERS.find(o => o.id === "coaching")!;
    expect(giftPriceInCents("basic3")).toBe(basic.amount! * 3 * 100);
    expect(giftPriceInCents("basic12")).toBe(basic.yearly!.amount * 100);
    expect(giftPriceInCents("coaching")).toBe(coaching.amount! * 3 * 100);
    for (const p of GIFT_PROGRAMS) expect(giftPriceInCents("program", p.slug)).toBe(p.price * 100);
    expect(giftPriceInCents("program", "nope")).toBeNull();
    expect(GIFTS).toHaveLength(4);
  });

  it("leaves water polo out of the gift programs", () => {
    expect(GIFT_PROGRAMS.some(p => p.slug.includes("water-polo"))).toBe(false);
    expect(GIFT_PROGRAMS.length).toBeGreaterThan(5);
  });

  it("makes readable codes and finds them however they are typed", () => {
    const code = makeGiftCode(n => randomBytes(n));
    expect(code).toMatch(/^ML-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
    expect(normaliseGiftCode(code.toLowerCase().replace(/-/g, " "))).toBe(code);
    expect(normaliseGiftCode(code.replace("ML-", ""))).toBe(code);
  });

  it("lasts 3 years, as Australian law asks", () => {
    expect(giftExpiry(new Date("2026-12-13T00:00:00Z")).toISOString()).toBe("2029-12-13T00:00:00.000Z");
  });

  it("welcomes the person on 27 December, or the next morning after that", () => {
    // Bought 13 Dec, Sydney: welcome at 8am Sydney on 27 Dec.
    expect(giftWelcomeAt(new Date("2026-12-13T02:00:00Z")).toISOString()).toBe("2026-12-26T21:00:00.000Z");
    // Bought on Christmas Eve night, Sydney.
    expect(giftWelcomeAt(new Date("2026-12-24T12:00:00Z")).toISOString()).toBe("2026-12-26T21:00:00.000Z");
    // Bought 28 Dec: the next morning's job.
    const late = new Date("2026-12-28T01:00:00Z");
    expect(giftWelcomeAt(late).getTime() - late.getTime()).toBe(20 * 3600 * 1000);
  });

  it("knows Christmas Day in Sydney", () => {
    expect(isChristmasInSydney(new Date("2026-12-24T22:00:00Z"))).toBe(true); // 9am 25 Dec Sydney
    expect(isChristmasInSydney(new Date("2026-12-24T10:00:00Z"))).toBe(false);
  });

  it("puts the name, code, expiry and steps on the voucher, escaped", async () => {
    const html = await buildVoucherHtml({
      code: "ML-ABCD-EFGH",
      gift: "basic3",
      recipientName: "Sarah <b>Jones</b>",
      buyerName: "James",
      message: "Merry Christmas & see you in January",
      expiresAt: new Date("2029-12-13T00:00:00Z"),
      origin: "https://marinlazic.com",
    });
    expect(html).toContain("ML-ABCD-EFGH");
    expect(html).toContain("13 December 2029");
    expect(html).toContain("Sarah.");
    expect(html).not.toContain("<b>Jones</b>");
    expect(html).toContain("&amp; see you");
    expect(html).toContain("How to activate");
    expect(html).toContain("<svg");
  });
});
