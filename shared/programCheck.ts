/**
 * The program check (/program-check): the rules that turn one week of training
 * into a report on five things. Marin asked for these on 28 Dec 2026: push and
 * pull balance, planes of motion, progressive overload, volume and percentages,
 * and, added later the same day, ground to standing and loaded carries.
 *
 * Everything here is plain code with no AI in it, so the same program always
 * gets the same report. AI is only used to read the file (server/programRead.ts).
 */

export const MOVEMENTS = ["squat", "hinge", "push", "pull", "single", "core", "power", "cardio", "extra", "none"] as const;
export type Movement = (typeof MOVEMENTS)[number];

export const MOVEMENT_LABEL: Record<Movement, string> = {
  squat: "Squat",
  hinge: "Hinge",
  push: "Push",
  pull: "Pull",
  single: "Single leg",
  core: "Core and carry",
  power: "Power",
  cardio: "Cardio",
  extra: "Arms, shoulders, calves",
  none: "Not sure",
};

export type Plane = "sagittal" | "frontal" | "transverse";
export const PLANES: Plane[] = ["sagittal", "frontal", "transverse"];
export const PLANE_LABEL: Record<Plane, { name: string; plain: string }> = {
  sagittal: { name: "Sagittal", plain: "Forward and back" },
  frontal: { name: "Frontal", plain: "Side to side" },
  transverse: { name: "Transverse", plain: "Rotation" },
};

export type Dose = { sets?: number; reps?: string; kg?: number; pct?: number };
export type Exercise = {
  name: string;
  movement: Movement;
  sets: number;
  reps: string;
  kg?: number;
  pct?: number;
  minutes?: number;
  /** The hardest later week of the same exercise, when the program has one. */
  peak?: Dose;
  /** True when the program did not say how many sets, so 3 was assumed. */
  guessed?: boolean;
};
export type ProgramDay = { name: string; items: Exercise[] };
export type Program = {
  weeks: number;
  days: ProgramDay[];
  /** A progression rule written in the program, in its own words. */
  rule: string;
};

export const GOALS = { strength: "Get stronger", muscle: "Build muscle", sport: "Perform in my sport", health: "Feel good and stay healthy" } as const;
export type Goal = keyof typeof GOALS;
export const HARDER = { same: "It stays the same", feel: "I add weight when it feels easy", plan: "It is planned week by week" } as const;
export type Harder = keyof typeof HARDER;
export type Answers = { goal: Goal; harder: Harder };

// ─── What each exercise is ──────────────────────────────────────────────────

const RULES: [Movement, RegExp][] = [
  ["core", /plank|dead ?bug|pallof|crunch|sit.?up|\babs?\b|carry|carries|farmer|hollow|bird ?dog|leg raise|knee raise|russian twist|roll ?out|\bchops?\b|mountain climb|side bend|windmill|turkish|\bget.?ups?\b|(waiter|rack|yoke|overhead|suitcase) walk|torso rotation|landmine (rotation|twist)|copenhagen/],
  ["power", /jump|\bhops?\b|\bbounds?\b|bounding|slam|\bcleans?\b|snatch|jerk|throw|scoop toss|plyo|kettlebell swing|\bkb swing|\bswings?\b/],
  ["single", /split squat|lunge|step.?up|step.?down|single.?leg|one.?leg|pistol|bulgarian|rear foot|skater squat|cossack/],
  ["extra", /calf|calves|tricep|bicep|skull|forearm|push ?down|hammer curl|preacher|lateral raise|side raise|front raise|shrug|external rotation|internal rotation|adduct|abduct|clam|(monster|band) walk/],
  ["hinge", /deadlift|\brdls?\b|romanian|hip thrust|glute bridge|good morning|hamstring|(leg|nordic) curl|back extension|hyperextension|pull.?through|nordic/],
  ["squat", /squat|leg press|leg extension|wall sit/],
  ["extra", /curl/],
  ["pull", /\brows?\b|pull|chin.?up|\bchins\b|\blats?\b|rear delt/],
  ["push", /bench|press|push.?up|\bdips?\b|\bfly\b|flye|\bflies\b|\bpec\b|\bohp\b/],
  ["cardio", /\brun|jog|bike|cycl|\brower\b|rowing|\berg\b|swim|walk|interval|cardio|zone ?2|\bruck|\bspin|treadmill|elliptical|burpee|sprint|\bski/],
];

/** Gym shorthand written out: "lat raise" is a lateral raise, "lat pulldown" is the muscle. */
const plain = (name: string) =>
  name
    .toLowerCase()
    .replace(/lateral pull/g, "lat pull")
    .replace(/\blat (?=raise|lunge|step|bound|hop|jump|squat|walk)/g, "lateral ")
    .replace(/\bsl\b/g, "single leg")
    .replace(/\bbss\b/g, "bulgarian split squat")
    .replace(/\bghr\b|glute.?ham raise/g, "nordic curl")
    .replace(/\brow erg\b/g, "rower");

/** The movement from the exercise name, or "none" when the name is not known. */
export function movementOf(name: string): Movement {
  const s = plain(name);
  if (/\d+\s*(min|km\b)/.test(s) && /\brow|\brun|bike|swim|walk|ski/.test(s) && !/\d\s*[x×]\s*\d/.test(s)) return "cardio";
  return RULES.find(r => r[1].test(s))?.[0] ?? "none";
}

const FRONTAL = /lateral|side (lunge|plank|raise|bend|step)|suitcase|copenhagen|skater|cossack|curtsy|adduct|abduct|clam|(monster|band) walk/;
const TRANSVERSE = /rotation|rotate|twist|pallof|\bchops?\b|windmill|turkish|\bget.?ups?\b|bird ?dog|renegade|scoop toss/;

/**
 * The plane an exercise trains. Marin's rule: the bench press and other presses
 * and pulls are sagittal, because the load moves forward and back.
 */
export function planeOf(e: Pick<Exercise, "name" | "movement">): Plane | null {
  if (e.movement === "cardio" || e.movement === "none") return null;
  const s = plain(e.name);
  if (TRANSVERSE.test(s)) return "transverse";
  if (FRONTAL.test(s)) return "frontal";
  return "sagittal";
}

/** Getting off the floor to standing: get ups, burpees and anything that says so. */
const GROUND = /turkish|\btgu\b|\bget.?ups?\b|burpee|man.?maker|devil.?s? press|(ground|floor|lying|kneel(ing)?) to stand/;
/** Walking with a load. A suitcase deadlift or a farmer hold does not travel. */
const CARRY = /carry|carries|farmer|suitcase|(waiter|rack|yoke|overhead) walk|\bruck/;
const NOT_CARRY = /deadlift|squat|lunge|\bholds?\b|\brows?\b|step.?up/;
export const isGround = (name: string) => GROUND.test(plain(name));
export const isCarry = (name: string) => CARRY.test(plain(name)) && !NOT_CARRY.test(plain(name));

const VERTICAL_PUSH = /overhead|shoulder press|military|\bohp\b|arnold|landmine press|push press|handstand|\bpike\b|strict press/;
const VERTICAL_PULL = /pull.?up|chin.?up|\bchins\b|pull.?down|\blats?\b/;

// ─── Reps and percentages ───────────────────────────────────────────────────

/** "8-10" is 9, "5" is 5, "45s" and "AMRAP" are unknown. */
export function repsNumber(reps: string): number | null {
  const s = String(reps ?? "").toLowerCase();
  if (/\d\s*(s|sec|secs|seconds|m|min|mins|metres|meters|km)\b/.test(s)) return null;
  const n = (s.match(/\d+/g) ?? []).map(Number).filter(v => v > 0 && v <= 50);
  if (!n.length) return null;
  return n.length > 1 && /-|–|to/.test(s) ? (n[0] + n[1]) / 2 : n[0];
}

/** Percent of a one rep max. Written in the program, or worked out from the reps (Epley). */
export function pctOf(e: Pick<Exercise, "reps" | "pct">): number | null {
  if (e.pct) return e.pct;
  const r = repsNumber(e.reps);
  if (r == null) return null;
  return r <= 1 ? 100 : Math.round(100 / (1 + r / 30));
}

const LIFTS: Movement[] = ["squat", "hinge", "push", "pull", "single"];
const HEAVY = 80;
const LIGHT = 65;

// ─── Targets ────────────────────────────────────────────────────────────────
// Weekly sets for each movement, and the heavy sets (80% and up) for each goal.
// Coaching numbers for Marin to approve. ACSM 2026 gives about 10 sets a week
// per muscle group for muscle, and 80% and up for strength.

export const TARGET_SETS: Record<Goal, Partial<Record<Movement, number>>> = {
  strength: { squat: 6, hinge: 6, push: 8, pull: 8, single: 4, core: 4 },
  muscle: { squat: 10, hinge: 10, push: 10, pull: 10, single: 4, core: 4 },
  sport: { squat: 6, hinge: 6, push: 6, pull: 8, single: 6, core: 6 },
  health: { squat: 6, hinge: 6, push: 6, pull: 6, single: 4, core: 4 },
};
export const HEAVY_SETS: Record<Goal, number> = { strength: 8, muscle: 0, sport: 4, health: 2 };
/** Fewer than this many sets a week in a plane counts as a gap. */
export const PLANE_SETS = 4;
/** Sets a week of ground to standing work, and of loaded carries. */
/** The one-off program rewrite sold at the end of the report. */
export const REWRITE_QUESTIONS = [
  { id: "days", q: "How many days a week can you train?", options: ["2", "3", "4", "5", "6"] },
  { id: "minutes", q: "How long is each session?", options: ["30 minutes", "45 minutes", "60 minutes", "75 minutes or more"] },
  { id: "place", q: "Where do you train?", options: ["Full gym", "Hotel or small gym", "Home with weights", "Home, no weights"] },
  { id: "pain", q: "Any pain or injuries?", hint: "Where, how long, and what makes it worse. Write \"none\" if there is nothing." },
  { id: "lifts", q: "What are your best recent lifts?", hint: "Weight and reps, for example squat 100 kg for 5, bench 70 kg for 8. The sheet works out your weights from these. Write \"not sure\" if you don't know." },
  { id: "keep", q: "What do you want to keep, and what do you hate doing?", hint: "Lifts, classes, sport. Anything." },
  { id: "result", q: "What do you want this program to do for you?", hint: "One result you would be happy with." },
] as const satisfies readonly { id: string; q: string; hint?: string; options?: readonly string[] }[];

/** Marin looks at the first 10 programs himself. The page stops saying so after the tenth. */
export const AUDITS = 10;

export const REWRITE = {
  productId: "program-rewrite",
  name: "Program rewrite",
  description: "A 4 week program, rewritten from your report. Built around your days and your gym. One payment.",
  priceInCents: 24900,
  price: "A$249",
  /** Marin's promise, 28 Dec 2026. The days count from their answers. */
  delivery: "I email you a 4 week program as a spreadsheet within 3 working days of your answers.",
} as const;

/** Three working days on, in Sydney. Weekends are skipped, public holidays are not. */
export function deliveryDay(from: Date): string {
  const d = new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(from)}T00:00:00Z`);
  for (let left = 3; left > 0; ) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() % 6 !== 0) left--;
  }
  return new Intl.DateTimeFormat("en-AU", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(d);
}

export const GROUND_SETS = 3;

// ─── The report ─────────────────────────────────────────────────────────────

export type Status = "good" | "fix" | "missing";
export const STATUS_LABEL: Record<Status, string> = { good: "Good", fix: "Needs work", missing: "Missing" };
export type CheckId = "balance" | "planes" | "overload" | "volume" | "ground";
export const CHECK_TITLE: Record<CheckId, string> = {
  balance: "Push and pull",
  planes: "Planes of motion",
  overload: "Progressive overload",
  volume: "Volume and percentages",
  ground: "Ground to standing and carries",
};

type Base = { status: Status; finding: string; fix: string };
export type PlanRow = { lift: string; weeks: string[] };
export type Report = {
  goal: Goal;
  passed: number;
  headline: string;
  checks: {
    balance: Base & { push: number; pull: number; detail: string };
    planes: Base & { sets: Record<Plane, number> };
    overload: Base & { evidence: string[]; plan: PlanRow[] };
    volume: Base & {
      rows: { movement: Movement; sets: number; target: number }[];
      zones: { heavy: number; medium: number; light: number };
      heavyTarget: number;
      estimated: boolean;
    };
    /** Missing from reports saved before this check was added. */
    ground?: Base & { getUps: number; carries: number };
  };
  /** The first thing to fix, in words that follow "Start with". Null when all is good. */
  topGap: string | null;
  topFix: string | null;
  topCheck: CheckId | null;
};

const sets = (n: number) => `${n} ${n === 1 ? "set" : "sets"}`;
const list = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

function balance(items: Exercise[]): Report["checks"]["balance"] {
  const push = items.filter(e => e.movement === "push");
  const pull = items.filter(e => e.movement === "pull");
  const sum = (a: Exercise[]) => a.reduce((n, e) => n + e.sets, 0);
  const a = sum(push);
  const b = sum(pull);
  const vPush = sum(push.filter(e => VERTICAL_PUSH.test(e.name.toLowerCase())));
  const vPull = sum(pull.filter(e => VERTICAL_PULL.test(e.name.toLowerCase())));
  const none = [
    a > 0 && vPush === 0 && "overhead pressing",
    b > 0 && vPull === 0 && "pull ups or pulldowns",
    b > 0 && b - vPull === 0 && "rows",
  ].filter(Boolean) as string[];
  const detail = none.length ? `Not in this week: ${none.join(", ")}.` : "";
  const base = { push: a, pull: b, detail };
  if (!a && !b)
    return { ...base, status: "missing", finding: "There is no upper body pushing or pulling in this week.", fix: "Add one press and one row, 3 sets each, twice a week." };
  if (!b)
    return { ...base, status: "missing", finding: `You push for ${sets(a)} and never pull.`, fix: `Add ${sets(Math.min(a, 8))} of rows and pulldowns, split over two days.` };
  if (!a)
    return { ...base, status: "missing", finding: `You pull for ${sets(b)} and never push.`, fix: `Add ${sets(Math.min(b, 8))} of pressing, split over two days.` };
  const gap = Math.abs(a - b);
  // A big gap is closed from both sides, so the week does not get much longer.
  const close = (more: string, less: string) =>
    gap >= 6 ? `Take ${sets(Math.floor(gap / 2))} off your ${less} and add ${sets(Math.ceil(gap / 2))} of ${more}.` : `Add ${sets(gap)} of ${more} a week.`;
  if (b < a * 0.8)
    return { ...base, status: "fix", finding: `You push more than you pull: ${sets(a)} against ${b}.`, fix: close("rows or pulldowns", "pressing") };
  if (a < b * 0.6)
    return { ...base, status: "fix", finding: `You pull a lot more than you push: ${sets(b)} against ${a}.`, fix: close("pressing", "pulling") };
  return { ...base, status: "good", finding: `Your pushing and pulling are balanced: ${sets(a)} and ${b}.`, fix: "Keep pulling at least level with pushing when you change exercises." };
}

function planes(items: Exercise[]): Report["checks"]["planes"] {
  const s: Record<Plane, number> = { sagittal: 0, frontal: 0, transverse: 0 };
  for (const e of items) {
    const p = planeOf(e);
    if (p) s[p] += e.sets;
  }
  const low = (["frontal", "transverse"] as Plane[]).filter(p => s[p] < PLANE_SETS);
  const total = s.sagittal + s.frontal + s.transverse;
  const add: Record<string, string> = {
    frontal: "Add lateral lunges or side planks for side to side, 2 sets on two days.",
    transverse: "Add Pallof presses or cable chops for rotation, 2 sets on two days.",
  };
  if (!total) return { sets: s, status: "missing", finding: "There is no strength work in this week to sort into planes.", fix: "Add two strength days first." };
  if (!low.length)
    return { sets: s, status: "good", finding: "You train in all three planes.", fix: "Keep at least 4 sets a week side to side and 4 in rotation." };
  const zero = low.filter(p => s[p] === 0);
  const words = (p: Plane) => (p === "frontal" ? "side to side" : "rotation");
  return {
    sets: s,
    status: zero.length === 2 ? "missing" : "fix",
    finding:
      zero.length === 2
        ? "Everything you do goes forward and back. There is no side to side work and no rotation."
        : zero.length === 1
          ? `There is no ${words(zero[0])}${zero[0] === "frontal" ? " work" : ""} in this week.${low.length === 2 ? ` You have only ${sets(s[low.find(p => p !== zero[0])!])} of ${words(low.find(p => p !== zero[0])!)}.` : ""}`
          : `You have only ${low.map(p => `${sets(s[p])} of ${words(p)}`).join(" and ")}.`,
    fix: low.map(p => add[p]).join(" "),
  };
}

const doseText = (d: Dose) => `${d.sets ?? "?"} x ${d.reps || "?"}${d.pct ? ` at ${d.pct}%` : d.kg ? ` at ${d.kg} kg` : ""}`;

/** What went up between the first week and the hardest later week, or null. */
function progressed(e: Exercise): string | null {
  const p = e.peak;
  if (!p) return null;
  const r0 = repsNumber(e.reps);
  const r1 = repsNumber(p.reps ?? "");
  const up =
    (e.pct && p.pct && p.pct > e.pct) ||
    (e.kg && p.kg && p.kg > e.kg) ||
    (p.sets && p.sets > e.sets) ||
    (r0 && r1 && r1 > r0 && !(e.pct && p.pct && p.pct < e.pct) && !(e.kg && p.kg && p.kg < e.kg));
  if (!up) return null;
  return `${e.name}: ${doseText(e)}, up to ${doseText({ sets: p.sets ?? e.sets, reps: p.reps || e.reps, kg: p.kg ?? e.kg, pct: p.pct ?? e.pct })}`;
}

/** Four written weeks for one lift, starting from what the person does now. */
function fourWeeks(e: Exercise): PlanRow | null {
  const r = repsNumber(e.reps);
  if (r == null) return null;
  const n = Math.min(e.sets, 6);
  const easy = Math.max(1, n - 1);
  const m = String(e.reps).match(/(\d+)\s*(?:-|–|to)\s*(\d+)/);
  const base = Math.round(r);
  // Low reps go up in load. Higher reps go up in reps first, then load.
  if (base <= 6) {
    if (e.pct && e.pct <= 90) return { lift: e.name, weeks: [`${n} x ${base} at ${e.pct}%`, `${n} x ${base} at ${e.pct + 2.5}%`, `${n} x ${base} at ${e.pct + 5}%`, `${easy} x ${base} at ${e.pct - 5}%`] };
    return { lift: e.name, weeks: [`${n} x ${base}, same weight`, `${n} x ${base}, add 2.5%`, `${n} x ${base}, add 2.5%`, `${easy} x ${base}, week 1 weight`] };
  }
  const lo = m ? Number(m[1]) : base;
  const step = m ? Math.max(1, Math.round((Number(m[2]) - lo) / 2)) : 1;
  return { lift: e.name, weeks: [`${n} x ${lo}`, `${n} x ${lo + step}`, `${n} x ${lo + 2 * step}`, `${n} x ${lo}, add 2.5 to 5%`] };
}

function overload(items: Exercise[], program: Program, a: Answers): Report["checks"]["overload"] {
  const lifts = items.filter(e => LIFTS.includes(e.movement));
  const evidence = Array.from(new Set(lifts.map(progressed).filter(Boolean) as string[]));
  const tracked = lifts.filter(e => e.peak).length;
  const written = evidence.length > 0 && evidence.length >= Math.max(1, tracked / 2);
  const plan: PlanRow[] = [];
  const seen = new Set<string>();
  for (const m of LIFTS) {
    // The lift with the lowest reps is the main one for that movement.
    const main = lifts.filter(e => e.movement === m).sort((x, y) => (repsNumber(x.reps) ?? 99) - (repsNumber(y.reps) ?? 99))[0];
    const row = main && fourWeeks(main);
    if (row && !seen.has(row.lift.toLowerCase()) && plan.length < 4) {
      seen.add(row.lift.toLowerCase());
      plan.push(row);
    }
  }
  // Also used in the emails, so it cannot point at the four weeks shown on the page.
  const next = "Write the next four weeks down before you start. Add a rep or a little load each week.";
  if (!lifts.length)
    return { status: "missing", evidence: [], plan: [], finding: "There are no main lifts in this week, so there is nothing to build on.", fix: "Pick one squat, one hinge, one press and one row. Then add a rep or a little load each week." };
  if (written)
    return { status: "good", evidence: evidence.slice(0, 4), plan: [], finding: "It is there. Your program gets harder from week to week.", fix: "Log what you lift, so you know when you have earned the next step." };
  if (program.rule)
    return { status: "good", evidence: [`"${program.rule}"`], plan: [], finding: "It is there. Your program has a rule for getting harder.", fix: "Log what you lift, so you know when the rule applies." };
  if (a.harder === "same")
    return { status: "missing", evidence: [], plan, finding: "There is none. The program stays the same from week to week.", fix: next };
  return {
    status: "fix",
    evidence: [],
    plan,
    finding: a.harder === "plan" ? "You told me it is planned, but the plan is not in what you sent." : "You add weight by feel. Nothing is written down.",
    fix: a.harder === "plan" ? "Check your plan. Reps or load should go up each week on your main lifts." : next,
  };
}

function volume(items: Exercise[], a: Answers): Report["checks"]["volume"] {
  const target = { ...TARGET_SETS[a.goal] };
  const rows = (Object.keys(target) as Movement[]).map(m => ({
    movement: m,
    sets: items.filter(e => e.movement === m).reduce((n, e) => n + e.sets, 0),
    target: target[m]!,
  }));
  const zones = { heavy: 0, medium: 0, light: 0 };
  let estimated = false;
  for (const e of items) {
    if (!LIFTS.includes(e.movement)) continue;
    const p = pctOf(e);
    if (p == null) continue;
    if (!e.pct) estimated = true;
    zones[p >= HEAVY ? "heavy" : p >= LIGHT ? "medium" : "light"] += e.sets;
  }
  const heavyTarget = HEAVY_SETS[a.goal];
  // Within one set of the target is close enough to call it covered.
  const low = rows.filter(r => r.sets < r.target - 1).sort((x, y) => x.sets / x.target - y.sets / y.target);
  const half = low.filter(r => r.sets < r.target / 2);
  const needHeavy = zones.heavy < heavyTarget;
  const tooLight = a.goal === "muscle" && zones.light > zones.heavy + zones.medium;
  const name = (r: { movement: Movement }) => MOVEMENT_LABEL[r.movement].toLowerCase();
  const finding = [
    low.length ? `You are low on ${list(low.map(name))}.` : "You do enough sets for every movement.",
    needHeavy
      ? zones.heavy
        ? `Only ${sets(zones.heavy)} at 80% or more.`
        : "Nothing is heavy. No sets are at 80% or more."
      : tooLight
        ? "Most of your sets are light, under 65%."
        : "",
  ].filter(Boolean).join(" ");
  const fix = [
    low.length ? `Add ${list(low.slice(0, 3).map(r => `${sets(r.target - r.sets)} of ${name(r)}`))} a week.` : "",
    needHeavy ? `Do ${sets(heavyTarget)} a week at 80% or more. That is about 3 to 7 reps.` : tooLight ? "Move your main lifts to 8 to 12 reps, about 70 to 80%." : "",
  ].filter(Boolean).join(" ");
  return {
    rows, zones, heavyTarget, estimated, finding,
    status: half.length >= 3 ? "missing" : low.length || needHeavy || tooLight ? "fix" : "good",
    fix: fix || "Hold these numbers for this block. Add sets only when progress stops.",
  };
}

function ground(items: Exercise[]): NonNullable<Report["checks"]["ground"]> {
  const sum = (f: (name: string) => boolean) => items.filter(e => f(e.name)).reduce((n, e) => n + e.sets, 0);
  const getUps = sum(isGround);
  const carries = sum(isCarry);
  const lowG = getUps < GROUND_SETS;
  const lowC = carries < GROUND_SETS;
  const base = { getUps, carries };
  const fix = [
    lowG && `Add ${sets(GROUND_SETS - getUps)} of Turkish get ups a week, 2 or 3 each side.`,
    lowC && `Add ${sets(GROUND_SETS - carries)} of farmer or suitcase carries a week, 30 to 40 metres.`,
  ].filter(Boolean).join(" ");
  if (!lowG && !lowC)
    return { ...base, status: "good", finding: `You get off the floor and you carry load: ${sets(getUps)} and ${carries}.`, fix: "Keep both in when you change exercises. Go heavier when the last set is easy." };
  if (!getUps && !carries)
    return { ...base, status: "missing", finding: "Nothing takes you from the floor to standing, and you never walk with a load.", fix };
  const part = (n: number, none: string, some: string) => (n ? `You have only ${sets(n)} of ${some}.` : none);
  return {
    ...base,
    status: "fix",
    finding: [
      lowG ? part(getUps, "Nothing takes you from the floor to standing.", "ground to standing work") : `You have ${sets(getUps)} of ground to standing work.`,
      lowC ? part(carries, "You never walk with a load.", "loaded carries") : `You have ${sets(carries)} of loaded carries.`,
    ].join(" "),
    fix,
  };
}

const GAP_WORDS: Record<CheckId, string> = {
  balance: "your push and pull balance",
  planes: "your planes of motion",
  overload: "progressive overload",
  volume: "your volume and percentages",
  ground: "ground to standing and carries",
};

/** How many checks a report has. Reports saved before the fifth check have four. */
export const checkCount = (r: Report) => Object.keys(r.checks).length;

export function buildReport(program: Program, a: Answers): Report {
  const items = program.days.flatMap(d => d.items);
  const checks = { balance: balance(items), planes: planes(items), overload: overload(items, program, a), volume: volume(items, a), ground: ground(items) };
  const ids: CheckId[] = ["overload", "balance", "volume", "planes", "ground"];
  const top = ids.find(i => checks[i].status === "missing") ?? ids.find(i => checks[i].status === "fix") ?? null;
  const passed = ids.filter(i => checks[i].status === "good").length;
  const COUNT = ["", "One", "Two", "Three"];
  return {
    goal: a.goal,
    passed,
    headline:
      passed === ids.length
        ? "Nothing missing. Keep going."
        : passed === ids.length - 1
          ? "Good program. One thing to fix."
          : passed === 0
            ? "You train. The program needs work."
            : `${COUNT[passed]} ${passed === 1 ? "thing is" : "things are"} good. ${COUNT[ids.length - passed] ?? "Four"} need work.`,
    checks,
    topCheck: top,
    topGap: top && GAP_WORDS[top],
    topFix: top && checks[top].fix,
  };
}

// ─── Cleaning what was read ─────────────────────────────────────────────────

/**
 * Names go into an email, so they are cut down to plain words: no links, no
 * markup, nothing long.
 */
const PLAIN = new RegExp("[^\\p{L}\\p{N}\\s().+/&'’,%°:-]", "gu");
export function cleanText(v: unknown, max = 60): string {
  return String(v ?? "")
    .replace(/https?:\S*|www\.\S*/gi, " ")
    // A dot stays only inside a number, so "2.5 kg" survives and a web address does not.
    .replace(/\.(?!\d)|(?<!\d)\./g, " ")
    .replace(PLAIN, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

const num = (v: unknown, lo: number, hi: number) => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) && n >= lo && n <= hi ? n : undefined;
};

function cleanDose(d: any): Dose | undefined {
  if (!d || typeof d !== "object") return undefined;
  const s = num(d.sets, 1, 20);
  const out: Dose = { sets: s && Math.round(s), reps: cleanText(d.reps, 20) || undefined, kg: num(d.kg, 1, 600), pct: num(d.pct, 20, 110) };
  return out.sets || out.reps || out.kg || out.pct ? out : undefined;
}

/** Turns whatever the reader returned into a safe Program. The name decides the movement first. */
export function normalizeProgram(raw: any): Program {
  const days: ProgramDay[] = (Array.isArray(raw?.days) ? raw.days : []).slice(0, 14).map((d: any, i: number) => ({
    name: cleanText(d?.name, 40) || `Day ${i + 1}`,
    items: (Array.isArray(d?.items) ? d.items : [])
      .slice(0, 40)
      .map((e: any): Exercise => {
        const name = cleanText(e?.name);
        const known = movementOf(name);
        const movement = known !== "none" ? known : MOVEMENTS.includes(e?.movement) ? (e.movement as Movement) : "none";
        const dose = cleanDose(e) ?? {};
        return {
          name, movement,
          sets: dose.sets ?? (movement === "cardio" ? 1 : 3),
          reps: dose.reps ?? "",
          kg: dose.kg, pct: dose.pct,
          minutes: num(e?.minutes, 1, 600),
          peak: cleanDose(e?.peak),
          guessed: e?.guessed === true || (!dose.sets && movement !== "cardio") || undefined,
        };
      })
      .filter((e: Exercise) => e.name),
  })).filter((d: ProgramDay) => d.items.length);
  return { weeks: Math.round(num(raw?.weeks, 1, 104) ?? 1), days, rule: cleanText(raw?.rule, 160) };
}

// ─── Reading pasted text without AI ─────────────────────────────────────────
// The backup when Gemini cannot answer. Handles one exercise per line.

const HEAD = /^(day\s*\w+|(mon|tues?|wed(nes)?|thu(rs?)?|fri|sat(ur)?|sun)(day)?\b|session\s*\w+|workout\s*\w+)/i;
const RULE = /(add|increase|progress|go up|\+)\D{0,20}\d+([.,]\d+)?\s*(kg|lbs?|%|reps?)[^\n]{0,60}(week|session|time|when|each|every)?/i;

function parseLine(raw: string): Record<string, unknown> | null {
  const s = raw.replace(/^\s*(?:[-*•]\s*|\d+[.)]\s+|[A-H]\d?[.):]\s*|[A-H]\d\s+)/i, "").trim();
  if (!s || /^(rest|off)\b/i.test(s)) return null;
  const m = s.match(/(\d+)\s*(?:x|×|\*|sets?\s*(?:of|x)?)\s*(\d+(?:\s*(?:-|–|to)\s*\d+)?\s*(?:s|sec|secs|m|min)?\b)?/i);
  const min = s.match(/(\d+)\s*(?:min|mins|minutes)\b/i);
  const km = s.match(/([\d.]+)\s*km\b/i);
  const pct = s.match(/(\d+(?:\.\d+)?)\s*%/);
  const kg = s.match(/(\d+(?:\.\d+)?)\s*kg\b/i);
  const cut = s.search(/[\s,(@:-]*\d/);
  const name = (cut > 2 ? s.slice(0, cut) : s.replace(/^\d+\s*(x|×)\s*\d+\S*\s*/i, "")).trim();
  const minutes = min ? +min[1] : km ? Math.round(+km[1] * 6) : undefined;
  const cardio = movementOf(s) === "cardio";
  return { name: name || s, movement: movementOf(s), sets: m ? +m[1] : undefined, reps: m?.[2]?.trim(), pct: pct?.[1], kg: kg?.[1], minutes: cardio ? (minutes ?? 20) : undefined, guessed: !m && !cardio };
}

export function parseProgramText(text: string): Program {
  type Raw = { name: string; items: Record<string, any>[] };
  const weeks: Raw[][] = [[]];
  let day: Raw | null = null;
  const add = (l: string) => {
    const e = parseLine(l);
    if (!e) return;
    const w = weeks[weeks.length - 1];
    if (!day) w.push((day = { name: `Day ${w.length + 1}`, items: [] }));
    day.items.push(e);
  };
  const rule = text.match(RULE)?.[0] ?? "";
  for (let l of text.split(/\r?\n/).slice(0, 1500)) {
    // A spreadsheet arrives as "Sheet: Week 1" lines and tab separated rows.
    l = l.replace(/^Sheet:\s*/i, m => (/^Sheet:\s*(week|day|mon|tue|wed|thu|fri|sat|sun)/i.test(l) ? "" : m));
    if (/^Sheet:/i.test(l) || /^\W*(exercise|movement|lift)s?\b.*\b(sets?|reps?)\b/i.test(l)) continue;
    const cells = l.split("\t").map(c => c.replace("(date)", "").trim()).filter(Boolean);
    if (cells.length >= 3 && /[a-z]{3}/i.test(cells[0]) && /^\d{1,2}$/.test(cells[1]) && /^\d/.test(cells[2])) {
      const extra = cells.slice(3).join(" ");
      l = `${cells[0].replace(/[,;]/g, " ")} ${cells[1]}x${cells[2]}${extra ? ` ${extra.replace(/[,;]/g, " ")}` : ""}`;
    }
    l = l.replace(/\t+/g, " ").trim().slice(0, 200);
    if (!l) continue;
    if (RULE.test(l) && movementOf(l) === "none") continue;
    if (/^week\s*(\d+|one|two|three|four)\b/i.test(l)) {
      if (weeks[weeks.length - 1].length) weeks.push([]);
      day = null;
      continue;
    }
    const h = l.match(HEAD);
    const short = !/\d/.test(l) && (/:$/.test(l) || /^(push|pull|legs|upper|lower|full body)( (day|body))?$/i.test(l));
    if (h || short) {
      const rest = h ? l.slice(h[0].length).replace(/^[\s:.,–-]+/, "") : "";
      if (/^(rest|off)\b/i.test(rest)) continue;
      const has = /\d/.test(rest);
      weeks[weeks.length - 1].push((day = { name: has ? h![0] : l.replace(/:$/, ""), items: [] }));
      if (has) rest.split(/[,;]/).forEach(add);
    } else l.split(/[,;]/).forEach(add);
  }
  const used = weeks.filter(w => w.some(d => d.items.length));
  const first = used[0] ?? [];
  // Later weeks only matter for whether the same lift got harder.
  const load = (e: Record<string, any>) => (+e.pct || +e.kg || 0) * 1000 + (+e.sets || 0) * (repsNumber(e.reps ?? "") ?? 1);
  for (const e of first.flatMap(d => d.items)) {
    const later = used.slice(1).flatMap(w => w.flatMap(d => d.items)).filter(x => x.name.toLowerCase() === e.name.toLowerCase());
    if (later.length) e.peak = later.sort((a, b) => load(b) - load(a))[0];
  }
  return normalizeProgram({ weeks: used.length || 1, days: first, rule });
}

/** Enough was read to say something useful. */
export const readableProgram = (p: Program) => p.days.flatMap(d => d.items).filter(e => e.movement !== "none").length >= 2;

export const SAMPLE_TEXT = `Day 1 Push
Bench press 4x8
Incline dumbbell press 4x10
Shoulder press 3x10
Lateral raise 3x15
Triceps pushdown 3x12

Day 2 Pull
Lat pulldown 3x10
Seated cable row 3x10
Bicep curl 4x12

Day 3 Legs
Leg press 4x10
Leg extension 3x12
Leg curl 3x12
Calf raise 4x15`;
