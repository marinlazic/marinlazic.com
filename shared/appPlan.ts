// Programs in the app: the monthly plan where Marin puts the person on one of
// his programs in the Bridge Athletic app.
//
// The flow, all online, by email and forms, never a call:
// 1. The pricing page button goes to /app/start, which explains the steps and
//    starts a Stripe monthly subscription (appPlan.checkout).
// 2. Stripe sends them to /app/welcome. It asks a few short questions: their
//    WhatsApp number, the email for the app, their phone, days a week, where
//    they train, injuries, and which program looks right (optional). The
//    webhook also emails them the same link, in case they close the tab.
// 3. Marin gets an alert at payment, and a second one with the answers and
//    their WhatsApp number. He messages them on WhatsApp to say hello, finds
//    out what they want and picks the right program (Marin, 18 Dec 2026: a
//    Bridge invite link only lasts about 30 days, and the hello matters).
// 4. Marin invites them in Bridge and assigns the program. The person opens
//    the invite, signs in to the app with the same email and it is there.
//
// Bridge has no public API, so step 4 is the one thing Marin does by hand.
//
// The price must match the app row in client/src/data/pricing.ts. A test checks it.
import { z } from "zod";
import { PROGRAMS } from "./programs";
import { QUESTIONS } from "./assessment";
import { matchProgram } from "./offer";

export const APP_PLAN = {
  id: "app",
  productId: "app-programs-bridge",
  name: "Programs in the app",
  description: "One of Marin Lazic's programs in the Bridge Athletic app. A video for every exercise, your loads logged, a new block every 4 weeks. Cancel any time.",
  currency: "aud",
  priceInCents: 6900,
} as const;

// False hides the checkout and the pricing page shows "Join the list" again.
export const APP_OPEN = true;

// How long Marin has to send the Bridge invite. Shown on the start page, the
// welcome page and in both emails, so the promise is the same everywhere.
export const APP_SETUP_TIME = "within 24 hours";

export const BRIDGE_IOS_URL = "https://apps.apple.com/au/app/bridgetracker/id1024299963";
export const BRIDGE_ANDROID_URL = "https://play.google.com/store/apps/details?id=com.bridgeathletic.tracker";

/** The steps, from paying to training. Shown before and after payment and in the emails. */
export const APP_STEPS = [
  { title: "Pay", what: "By card through Stripe. Monthly, cancel any time." },
  { title: "Tell me about you", what: "A few short questions and your WhatsApp number. About 2 minutes, less if you did my assessment." },
  { title: "Say hello on WhatsApp", what: `I message you ${APP_SETUP_TIME}. You tell me what you want and I pick the right program with you.` },
  { title: "Accept your invite", what: "I add you to my Bridge team. The invite comes by email. Set a password, download BridgeAthletic and sign in with that same email." },
  { title: "Train", what: "Your program is in the app. Every session has sets, reps, a video for each exercise and a place to log your loads. A new block every 4 weeks." },
] as const;

export const PICK_FOR_ME = "pick-for-me";

/** The programs someone can choose, by slug and name, plus "pick for me". */
export const APP_PROGRAM_CHOICES: { slug: string; name: string }[] = [
  ...PROGRAMS.map(p => ({ slug: p.slug, name: p.name })),
  { slug: PICK_FOR_ME, name: "Not sure yet. We pick on WhatsApp" },
];

export function appProgramName(slug: string): string {
  return APP_PROGRAM_CHOICES.find(c => c.slug === slug)?.name ?? slug;
}

export const PHONES = ["iPhone", "Android"] as const;
export const APP_TRAIN_WHERE = ["Full gym", "Home gym", "Pool", "Bodyweight only"] as const;

const text = (max: number) => z.string().trim().max(max);

export const appIntakeSchema = z.object({
  token: z.string().min(10).max(1000),
  name: text(200).min(1, "Please add your name."),
  program: z.string().trim().max(120).optional().default(PICK_FOR_ME).transform(v => v || PICK_FOR_ME),
  whatsapp: text(40).min(6, "Please add your WhatsApp number."),
  goal: text(1000).optional().default(""),
  appEmail: z.string().trim().email().max(320),
  phone: z.enum(PHONES),
  daysPerWeek: z.number().int().min(1).max(7),
  trainWhere: z.array(z.enum(APP_TRAIN_WHERE)).min(1, "Please pick where you train."),
  injuries: text(1500).optional().default(""),
  anythingElse: text(1500).optional().default(""),
});

export type AppIntake = Omit<z.infer<typeof appIntakeSchema>, "token">;

/** The answers as labelled lines, for Marin's email. */
export function appIntakeLines(i: AppIntake): [string, string][] {
  return [
    ["Name", i.name],
    ["WhatsApp", i.whatsapp || "-"],
    ["Their pick", appProgramName(i.program)],
    ["Goal", i.goal || "-"],
    ["Email for the app", i.appEmail],
    ["Phone", i.phone],
    ["Days a week", String(i.daysPerWeek)],
    ["Trains at", i.trainWhere.join(", ")],
    ["Injuries", i.injuries || "None"],
    ["Anything else", i.anythingElse || "-"],
  ];
}

// ─── Answers already given in the site assessment ──────
// Someone who did the assessment should not answer the same things again.
// The welcome page fills these in from their latest report and only asks
// what the assessment never asked: the app email, the phone and where they train.

const DAYS_FROM_FREQUENCY: Record<string, number> = { "0-1": 2, "2": 2, "3": 3, "4-5": 4, "6+": 5 };

function optionLabel(questionId: string, value: unknown): string {
  if (typeof value !== "string" || !value) return "";
  const q = QUESTIONS.find(x => x.id === questionId);
  return q?.options?.find(o => o.value === value)?.label ?? "";
}

export type AssessmentPrefill = {
  /** When the assessment was done, as YYYY-MM-DD. */
  date: string;
  prefill: Partial<AppIntake>;
  /** What was carried over, as labelled lines for the page. */
  lines: [string, string][];
};

export function prefillFromAssessment(answers: Record<string, unknown>, name: string | null | undefined, date: Date | string): AssessmentPrefill {
  const prefill: Partial<AppIntake> = {};
  const lines: [string, string][] = [];
  if (name?.trim()) prefill.name = name.trim();
  const program = matchProgram(answers);
  if (program) {
    prefill.program = program.slug;
    lines.push(["Program that fits your answers", program.name]);
  }
  const goal = optionLabel("primary-goal", answers["primary-goal"]);
  if (goal) {
    prefill.goal = goal;
    lines.push(["Your main goal", goal]);
  }
  const days = DAYS_FROM_FREQUENCY[String(answers["training-frequency"] ?? "")];
  if (days) {
    prefill.daysPerWeek = days;
    lines.push(["Days a week", String(days)]);
  }
  const injuries = String(answers["current-injuries"] ?? "");
  if (injuries) {
    prefill.injuries = injuries === "none" ? "" : optionLabel("current-injuries", injuries);
    lines.push(["Injuries", optionLabel("current-injuries", injuries) || "-"]);
  }
  return { date: new Date(date).toISOString().slice(0, 10), prefill, lines };
}
