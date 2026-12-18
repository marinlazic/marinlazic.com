// Gift vouchers, Christmas 2026.
//
// How it fits together
// 1. /gift sells four gifts at full price (no discount). The buyer pays once
//    through Stripe (gifts.checkout) and names the person it is for.
// 2. The webhook (or the return to /gift/thanks) saves a voucher with a code,
//    and emails the buyer a thank you with the voucher PDF to print.
// 3. The daily job emails the person: on Christmas morning only if the buyer
//    ticked that box, then a welcome with the activation steps on 27 December
//    (or the day after purchase, for gifts bought later), then one reminder.
// 4. /redeem takes the code. Basic and coaching start as a Stripe subscription
//    with a free trial for the months that were paid for, and no card, so
//    nothing is charged and it ends by itself unless they add a card. A
//    program gift alerts Marin, who sends the Bridge link by hand.
//
// Prices must match client/src/data/pricing.ts and shared/programs.ts. A test checks it.
import { BASIC_PLAN } from "./membership";
import { COACHING_PLAN } from "./coaching";
import { PROGRAMS } from "./programs";

export type GiftId = "basic3" | "basic12" | "program" | "coaching";

export type Gift = {
  id: GiftId;
  name: string;
  /** One line for the voucher and emails. */
  line: string;
  /** Months of access the code turns on. 0 for a program. */
  months: number;
  /** Price in cents. A program gift takes the program's own price. */
  priceInCents: number;
};

export const GIFTS: Gift[] = [
  {
    id: "basic3",
    name: "Basic, 3 months",
    line: "3 months of Basic. A program built from your goals, new every 4 weeks.",
    months: 3,
    priceInCents: BASIC_PLAN.priceInCents * 3,
  },
  {
    id: "basic12",
    name: "Basic, 1 year",
    line: "A year of Basic. A program built from your goals, new every 4 weeks.",
    months: 12,
    priceInCents: BASIC_PLAN.yearlyPriceInCents,
  },
  {
    id: "program",
    name: "One program",
    line: "A training program in the Bridge app, with a video for every exercise.",
    months: 0,
    priceInCents: 0,
  },
  {
    id: "coaching",
    name: "1:1 coaching, 3 months",
    line: "The first 3 months of 1:1 online coaching with Marin.",
    months: COACHING_PLAN.minMonths,
    priceInCents: COACHING_PLAN.priceInCents * COACHING_PLAN.minMonths,
  },
];

/** Programs that can be given. Water polo programs are left out of the gift page. */
export const GIFT_PROGRAMS = PROGRAMS.filter(p => p.section !== "water-polo").map(p => ({ slug: p.slug, name: p.name, price: p.price, weeks: p.weeks, buyUrl: p.buyUrl }));

export function giftById(id: string): Gift | undefined {
  return GIFTS.find(g => g.id === id);
}

/** What the buyer pays, in cents, or null when the choice is not valid. */
export function giftPriceInCents(id: GiftId, programSlug?: string | null): number | null {
  const g = giftById(id);
  if (!g) return null;
  if (g.id !== "program") return g.priceInCents;
  const p = GIFT_PROGRAMS.find(x => x.slug === programSlug);
  return p ? p.price * 100 : null;
}

/** The one line printed on the voucher. */
export function giftLine(id: GiftId, programSlug?: string | null): string {
  if (id === "program") {
    const p = GIFT_PROGRAMS.find(x => x.slug === programSlug);
    if (p) return `${p.name}. ${p.weeks} weeks in the Bridge app, with a video for every exercise.`;
  }
  return giftById(id)?.line ?? "";
}

export function giftTitle(id: GiftId, programSlug?: string | null): string {
  if (id === "program") {
    const p = GIFT_PROGRAMS.find(x => x.slug === programSlug);
    if (p) return p.name;
  }
  return giftById(id)?.name ?? "Gift";
}

/** Australian law: a gift voucher must last at least 3 years. */
export const GIFT_VALID_YEARS = 3;

export function giftExpiry(from: Date): Date {
  const d = new Date(from);
  d.setFullYear(d.getFullYear() + GIFT_VALID_YEARS);
  return d;
}

// Codes: ML- then 8 letters and digits, with look alike characters (0 O 1 I L) left out.
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function makeGiftCode(random: (n: number) => Uint8Array): string {
  const bytes = random(8);
  let s = "";
  for (let i = 0; i < 8; i++) s += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  return `ML-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Upper case, no spaces, dashes put back, so "ml abcd efgh" finds ML-ABCD-EFGH. */
export function normaliseGiftCode(raw: string): string {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^ML/, "");
  if (s.length !== 8) return raw.trim().toUpperCase();
  return `ML-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** "12 December 2029", in Sydney time. */
export function formatDateAu(d: Date) {
  return d.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "Australia/Sydney" });
}

// ─── When the person hears from Marin ───────────────────
// Sydney time. The daily job runs at 9am Sydney (22:00 UTC in summer).

/** The Sydney calendar date of a moment, as [year, month 1-12, day]. */
export function sydneyDate(d: Date): [number, number, number] {
  const parts = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d);
  const get = (t: string) => Number(parts.find(p => p.type === t)?.value);
  return [get("year"), get("month"), get("day")];
}

/**
 * When the welcome email with the activation steps goes to the person.
 * Bought in December before the 27th: on 27 December, after the presents are
 * open. Otherwise: the next morning.
 */
export function giftWelcomeAt(boughtAt: Date): Date {
  const [y, m, d] = sydneyDate(boughtAt);
  // 27 December, 8am Sydney (21:00 UTC on the 26th), so the 9am job picks it up.
  if (m === 12 && d < 27) return new Date(Date.UTC(y, 11, 26, 21, 0, 0));
  return new Date(boughtAt.getTime() + 20 * 3600 * 1000);
}

/** True on 25 December in Sydney. */
export function isChristmasInSydney(now: Date): boolean {
  const [, m, d] = sydneyDate(now);
  return m === 12 && d === 25;
}

/** The reminder to people who have not activated: 19 days after the welcome. */
export const GIFT_REMINDER_DAYS = 19;

/** The three steps, printed on the back of the voucher and in the welcome email. */
export const GIFT_STEPS = [
  { h: "Go to marinlazic.com/redeem", t: "Or scan the code on the front with your phone camera." },
  { h: "Enter the code", t: "Add your email. That is all it asks for." },
  { h: "Start training", t: "Basic: answer six questions and your first program is built. Coaching: answer the start questions. Program: I email your Bridge link." },
] as const;
