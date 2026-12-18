// 1:1 online coaching: what someone gets after they say yes.
//
// The flow, all online, by email and forms, never a call:
// 1. Marin emails a lead the link to /coaching/start (after they say yes).
// 2. /coaching/start says what 1:1 online coaching is and starts a Stripe
//    monthly subscription (coaching.checkout).
// 3. Stripe sends them to /coaching/welcome, which asks the start questions
//    (the intake below). The webhook also emails them a link to the same form
//    in case they close the tab.
// 4. Marin gets the answers by email and builds the program in Bridge.
//
// The price must match the 1:1 coaching row in client/src/data/pricing.ts.
// A test checks it.
import { z } from "zod";

export const COACHING_PLAN = {
  id: "coaching",
  productId: "coaching-1to1-online",
  name: "1:1 online coaching with Marin Lazic",
  description: "Online only. Your program in the Bridge Athletic app, changed every week from what you did. WhatsApp with me any day. 3 month minimum, then month to month.",
  currency: "aud",
  priceInCents: 150000,
  minMonths: 3,
} as const;

// Rates for 1:1 coaching. "standard" is the price on the pricing page.
// "water-polo" is Marin's price for water polo players (A$525 a month, set
// 18 Dec 2026). It is not listed on the pricing page; it is reached by the
// link /coaching/start?for=water-polo, sent to the Kit "Water Polo" list.
// The server only accepts these ids, so nobody can pick their own price.
export const COACHING_RATES = {
  standard: { priceInCents: COACHING_PLAN.priceInCents, name: COACHING_PLAN.name },
  "water-polo": { priceInCents: 52500, name: "1:1 online coaching for water polo with Marin Lazic" },
} as const;
export type CoachingRate = keyof typeof COACHING_RATES;
export const COACHING_RATE_IDS = Object.keys(COACHING_RATES) as [CoachingRate, ...CoachingRate[]];

/** The rate for a ?for= value from the address. Anything unknown is standard. */
export function coachingRate(value?: string | null): CoachingRate {
  return value === "water-polo" ? "water-polo" : "standard";
}

// What happens after payment. Shown on the start page, the welcome page and
// in the welcome email, so the promise is the same everywhere.
export const COACHING_TIMELINE = [
  { when: "Today", what: "Answer the start questions. About 8 minutes." },
  { when: "Within 2 days", what: "Your invite to the Bridge Athletic app arrives by email." },
  { when: "Within 5 days", what: "Your first 2 weeks are in the app. Week 1 includes simple tests so we have your starting numbers." },
  { when: "Every week", what: "You message me on WhatsApp: how training went, a trip, a sore spot. I change your next week from it." },
  { when: "Week 12", what: "We repeat the tests and compare. You get a written review and the plan for the next block." },
] as const;

export const TRAIN_WHERE = ["Full gym", "Home gym", "Pool", "Track or field", "Bodyweight only"] as const;
export const WEARABLES = ["WHOOP", "Garmin", "Oura", "Apple Watch", "Other", "None"] as const;
export const SESSION_LENGTHS = ["30 min", "45 min", "60 min", "75 min or more"] as const;

const text = (max: number) => z.string().trim().max(max);

export const intakeSchema = z.object({
  token: z.string().min(10).max(1000),
  name: text(200).min(1, "Please add your name."),
  location: text(200).min(1, "Please add where you live."),
  timeZone: text(80).optional().default(""),
  sport: text(300).min(1, "Please add your sport or main activity."),
  goal: text(1500).min(1, "Please add your main goal."),
  measure: text(600).optional().default(""),
  keyDates: text(800).optional().default(""),
  daysPerWeek: z.number().int().min(1).max(7),
  sessionLength: z.enum(SESSION_LENGTHS),
  otherTraining: text(1500).optional().default(""),
  trainWhere: z.array(z.enum(TRAIN_WHERE)).min(1, "Please pick where you train."),
  equipment: text(800).optional().default(""),
  injuriesNow: text(1500).optional().default(""),
  injuriesPast: text(1500).optional().default(""),
  doctorLimit: z.boolean(),
  doctorLimitDetails: text(1000).optional().default(""),
  numbers: text(1000).optional().default(""),
  wearable: z.enum(WEARABLES),
  appEmail: z.string().trim().email().max(320),
  whatsapp: text(40).min(6, "Please add your WhatsApp number."),
  anythingElse: text(2000).optional().default(""),
});

export type Intake = Omit<z.infer<typeof intakeSchema>, "token">;

/** The answers as labelled lines, for Marin's email and the admin view. */
export function intakeLines(i: Intake): [string, string][] {
  return [
    ["Name", i.name],
    ["Lives in", i.location + (i.timeZone ? ` (${i.timeZone})` : "")],
    ["Sport or activity", i.sport],
    ["Main goal, next 90 days", i.goal],
    ["How they will know it worked", i.measure || "-"],
    ["Season and key dates", i.keyDates || "-"],
    ["Days a week for strength work", String(i.daysPerWeek)],
    ["Session length", i.sessionLength],
    ["Other training each week", i.otherTraining || "-"],
    ["Trains at", i.trainWhere.join(", ")],
    ["Equipment notes", i.equipment || "-"],
    ["Injuries or pain now", i.injuriesNow || "None"],
    ["Past injuries, surgery, concussion", i.injuriesPast || "None"],
    ["Doctor has limited exercise", i.doctorLimit ? `Yes. ${i.doctorLimitDetails}` : "No"],
    ["Recent numbers", i.numbers || "-"],
    ["Wearable", i.wearable],
    ["Email for the Bridge app", i.appEmail],
    ["WhatsApp", i.whatsapp || "-"],
    ["Anything else", i.anythingElse || "-"],
  ];
}
