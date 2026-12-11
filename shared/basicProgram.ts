// Basic plan: the goals form and the program builder.
//
// A member answers six questions. buildProgram() turns the answers into a
// 4 week program. It is plain code, not AI, so every program follows the same
// rules every time:
// - every exercise sits in a pair (A1 and A2, B1 and B2, and so on)
// - each main lift is paired with a mobility exercise
// - week 1 ramps to a tested top set; weeks 2 and 3 are a percentage of it,
//   with a box for the kg; week 4 tests again so the member can see the change
// - kg only, no tempo
// - load goes up every week (more sets, more %, or more reps)
// - block 2 uses different exercises from block 1, block 3 from block 2

import { z } from "zod";

export const GOALS = [
  { id: "strength", label: "Get stronger" },
  { id: "muscle", label: "Build muscle" },
  { id: "fat-loss", label: "Lose fat and get fitter" },
  { id: "athletic", label: "Perform better in my sport" },
  { id: "general", label: "Feel fit and move well" },
] as const;

export const LEVELS = [
  { id: "new", label: "New to lifting, or back after a long break" },
  { id: "some", label: "I train, but not on a plan" },
  { id: "experienced", label: "I have lifted on a plan for 2 years or more" },
] as const;

export const EQUIPMENT = [
  { id: "gym", label: "A full gym" },
  { id: "dumbbells", label: "Dumbbells and a bench at home" },
  { id: "bodyweight", label: "No equipment" },
] as const;

export const LIMITS = [
  { id: "knee", label: "Knees" },
  { id: "back", label: "Lower back" },
  { id: "shoulder", label: "Shoulders" },
  { id: "hip", label: "Hips" },
] as const;

export const MINUTES = [
  { id: 30, label: "30 minutes" },
  { id: 45, label: "45 minutes" },
  { id: 60, label: "60 minutes" },
  { id: 75, label: "75 minutes or more" },
] as const;

export const AGES = [
  { id: "under-30", label: "Under 30" },
  { id: "30-39", label: "30 to 39" },
  { id: "40-49", label: "40 to 49" },
  { id: "50-59", label: "50 to 59" },
  { id: "60+", label: "60 or over" },
] as const;

export const SEXES = [
  { id: "female", label: "Female" },
  { id: "male", label: "Male" },
  { id: "other", label: "Rather not say" },
] as const;

export const STAGES = [
  { id: "none", label: "Neither" },
  { id: "perimenopause", label: "Perimenopause" },
  { id: "menopause", label: "After menopause" },
] as const;

export const SEASONS = [
  { id: "none", label: "I do not play a sport" },
  { id: "off", label: "Off season or pre season" },
  { id: "in", label: "In season, with games" },
] as const;

export const goalsSchema = z.object({
  goal: z.enum(["strength", "muscle", "fat-loss", "athletic", "general"]),
  level: z.enum(["new", "some", "experienced"]),
  equipment: z.enum(["gym", "dumbbells", "bodyweight"]),
  days: z.number().int().min(2).max(4),
  // Empty means no injuries. The form asks for "None" or at least one area.
  limits: z.array(z.enum(["knee", "back", "shoulder", "hip"])).max(4).default([]),
  injuryNote: z.string().trim().max(200).optional().default(""),
  minutes: z.number().int().min(30).max(90).optional().default(60),
  age: z.enum(["under-30", "30-39", "40-49", "50-59", "60+"]).optional(),
  sex: z.enum(["female", "male", "other"]).optional(),
  stage: z.enum(["none", "perimenopause", "menopause"]).optional().default("none"),
  sport: z.string().trim().max(80).optional().default(""),
  season: z.enum(["none", "off", "in"]).optional().default("none"),
  eventDate: z.string().trim().max(20).optional().default(""),
  dislikes: z.string().trim().max(200).optional().default(""),
  // Best recent set of 5, in kg. Optional. Used to print kg targets.
  best: z
    .object({ squat: z.number().min(0).max(500).optional(), bench: z.number().min(0).max(400).optional(), deadlift: z.number().min(0).max(500).optional() })
    .optional()
    .default({}),
  notes: z.string().trim().max(500).optional().default(""),
});

export type BasicGoalsInput = z.input<typeof goalsSchema>;

export type BasicGoals = z.infer<typeof goalsSchema>;

// ─── Exercise bank ──────────────────────────────────────

type Pattern =
  | "squat" | "hinge" | "hpush" | "hpull" | "vpush" | "vpull" | "single" | "core" | "carry"
  | "power" | "conditioning" | "bone"
  | "mob-hip" | "mob-ankle" | "mob-tspine" | "mob-shoulder";

type Equip = "gym" | "dumbbells" | "bodyweight";

type Limit = "knee" | "back" | "shoulder" | "hip";
type Ex = { name: string; equip: Equip[]; avoid?: Limit[]; loaded?: boolean; each?: boolean; time?: boolean; impact?: boolean };

const G: Equip[] = ["gym"];
const GD: Equip[] = ["gym", "dumbbells"];
const ALL: Equip[] = ["gym", "dumbbells", "bodyweight"];

// Variants in the order they are used: block 1 takes the first that fits,
// block 2 the next, and so on.
const BANK: Record<Pattern, Ex[]> = {
  squat: [
    { name: "Back squat", equip: G, avoid: ["back"], loaded: true },
    { name: "Goblet squat", equip: GD, loaded: true },
    { name: "Front squat", equip: G, loaded: true },
    { name: "Zercher squat", equip: G, loaded: true },
    { name: "Box squat", equip: G, avoid: ["back"], loaded: true },
    { name: "Dumbbell box squat", equip: GD, loaded: true },
    { name: "Bodyweight squat to box", equip: ALL },
    { name: "Split squat", equip: ALL, each: true },
    { name: "Spanish squat hold", equip: ALL, time: true },
  ],
  hinge: [
    { name: "Romanian deadlift", equip: G, loaded: true },
    { name: "Trap bar deadlift", equip: G, loaded: true },
    { name: "Dumbbell Romanian deadlift", equip: GD, loaded: true },
    { name: "Conventional deadlift", equip: G, avoid: ["back"], loaded: true },
    { name: "Single leg Romanian deadlift", equip: ALL, each: true },
    { name: "Hip thrust", equip: GD, loaded: true },
    { name: "Glute bridge", equip: ALL },
    { name: "Single leg glute bridge", equip: ALL, each: true },
  ],
  hpush: [
    { name: "Bench press", equip: G, loaded: true },
    { name: "Dumbbell bench press", equip: GD, loaded: true },
    { name: "Incline dumbbell press", equip: GD, loaded: true },
    { name: "Close grip bench press", equip: G, avoid: ["shoulder"], loaded: true },
    { name: "Push up", equip: ALL },
    { name: "Feet elevated push up", equip: ALL, avoid: ["shoulder"] },
  ],
  hpull: [
    { name: "Chest supported dumbbell row", equip: GD },
    { name: "Single arm dumbbell row", equip: GD, each: true },
    { name: "Seated cable row", equip: G },
    { name: "Barbell row", equip: G, avoid: ["back"] },
    { name: "Inverted row under a table", equip: ALL },
    { name: "Towel row on a door", equip: ALL },
  ],
  vpush: [
    { name: "Half kneeling single arm dumbbell press", equip: GD, avoid: ["shoulder"], each: true },
    { name: "Landmine press", equip: G, each: true },
    { name: "Seated dumbbell press", equip: GD, avoid: ["shoulder"] },
    { name: "Pike push up", equip: ALL, avoid: ["shoulder"] },
    { name: "Push up plus", equip: ALL },
  ],
  vpull: [
    { name: "Lat pulldown", equip: G },
    { name: "Chin up", equip: G },
    { name: "Single arm cable pulldown", equip: G, each: true },
    { name: "Dumbbell pullover", equip: GD, avoid: ["shoulder"] },
    { name: "Prone Y raise", equip: ALL },
    { name: "Sliding floor pulldown", equip: ALL },
  ],
  single: [
    { name: "Rear foot elevated split squat", equip: ALL, avoid: ["knee", "hip"], each: true },
    { name: "Reverse lunge", equip: ALL, each: true },
    { name: "Step up", equip: ALL, each: true },
    { name: "Walking lunge", equip: ALL, avoid: ["knee"], each: true },
    { name: "Lateral lunge", equip: ALL, avoid: ["hip"], each: true },
    { name: "Single leg box squat", equip: ALL, avoid: ["knee"], each: true },
  ],
  core: [
    { name: "Dead bug", equip: ALL },
    { name: "Side plank", equip: ALL, each: true, time: true },
    { name: "Pallof press", equip: G, each: true },
    { name: "Bear crawl hold", equip: ALL, time: true },
    { name: "Hollow hold", equip: ALL, avoid: ["back"], time: true },
    { name: "Bird dog", equip: ALL, each: true },
    { name: "Copenhagen plank", equip: ALL, avoid: ["hip"], each: true, time: true },
  ],
  carry: [
    { name: "Farmer carry", equip: GD, time: true, loaded: true },
    { name: "Suitcase carry", equip: GD, each: true, time: true, loaded: true },
    { name: "Front rack carry", equip: GD, time: true, loaded: true },
    { name: "Bear crawl", equip: ALL, time: true },
  ],
  power: [
    { name: "Box jump", equip: ALL, avoid: ["knee"], impact: true },
    { name: "Medicine ball slam", equip: G },
    { name: "Broad jump", equip: ALL, avoid: ["knee"], impact: true },
    { name: "Kettlebell swing", equip: GD, avoid: ["back"] },
    { name: "Squat jump", equip: ALL, avoid: ["knee"], impact: true },
    { name: "Plyo push up", equip: ALL, avoid: ["shoulder"], impact: true },
  ],
  conditioning: [
    { name: "Bike sprint", equip: G, time: true },
    { name: "Rower sprint", equip: G, time: true },
    { name: "Dumbbell thruster", equip: GD, avoid: ["shoulder"] },
    { name: "Burpee", equip: ALL, avoid: ["shoulder"], impact: true },
    { name: "Mountain climber", equip: ALL, time: true },
    { name: "Skater hop", equip: ALL, avoid: ["knee", "hip"], each: true, impact: true },
  ],
  bone: [
    { name: "Pogo hops", equip: ALL, avoid: ["knee"], impact: true },
    { name: "Drop landing from a low step", equip: ALL, avoid: ["knee"], impact: true },
    { name: "Heel drops", equip: ALL },
  ],
  "mob-hip": [
    { name: "90 90 hip switch", equip: ALL },
    { name: "Half kneeling hip flexor stretch", equip: ALL, each: true, time: true },
    { name: "Adductor rock back", equip: ALL, each: true },
  ],
  "mob-ankle": [
    { name: "Knee to wall ankle mobility", equip: ALL, each: true },
    { name: "Deep squat hold", equip: ALL, avoid: ["knee", "hip"], time: true },
    { name: "Elevated calf stretch", equip: ALL, each: true, time: true },
  ],
  "mob-tspine": [
    { name: "Open book rotation", equip: ALL, each: true },
    { name: "Thread the needle", equip: ALL, each: true },
    { name: "Cat cow", equip: ALL },
  ],
  "mob-shoulder": [
    { name: "Wall slide", equip: ALL },
    { name: "Band pull apart", equip: ALL },
    { name: "Scapular push up", equip: ALL },
  ],
};

/** Words from "exercises you hate". "Burpees, lunges" skips anything with burpee or lunge in its name. */
export function dislikeWords(goals: Pick<BasicGoals, "dislikes">): string[] {
  return (goals.dislikes || "")
    .toLowerCase()
    .split(/[,;\n/]|\band\b/)
    .map(w => w.trim().replace(/(es|s)$/, ""))
    .filter(w => w.length >= 3);
}

/** Every exercise name in a program, mobility left out. */
export function programExerciseNames(p: BasicProgram): string[] {
  return p.days.flatMap(d => d.pairs.flatMap(pair => pair.exercises.filter(e => e.role !== "mobility").map(e => e.name)));
}

function pick(pattern: Pattern, goals: BasicGoals, block: number, skip: Set<string>, preferLoaded = false): Ex {
  const disliked = dislikeWords(goals);
  const noImpact = goals.age === "60+";
  const fits = BANK[pattern].filter(
    e =>
      e.equip.includes(goals.equipment) &&
      !(e.avoid ?? []).some(a => goals.limits.includes(a)) &&
      !(noImpact && e.impact) &&
      !disliked.some(w => e.name.toLowerCase().includes(w)),
  );
  const list = fits.length ? fits : BANK[pattern].filter(e => e.equip.includes(goals.equipment));
  let pool = list.length ? list : BANK[pattern];
  // Main lifts: use a loaded lift while an unused one is left.
  if (preferLoaded && goals.equipment !== "bodyweight") {
    const loaded = pool.filter(e => e.loaded && !skip.has(e.name));
    if (loaded.length) pool = loaded;
  }
  // Rotate by block so the next program uses different exercises.
  for (let i = 0; i < pool.length; i++) {
    const ex = pool[(block - 1 + i) % pool.length];
    if (!skip.has(ex.name)) {
      skip.add(ex.name);
      return ex;
    }
  }
  return pool[(block - 1) % pool.length];
}

// ─── Program shape ──────────────────────────────────────

export type WeekPrescription = { sets: number; reps: string; load: string };
export type ProgramExercise = { code: string; name: string; role: "main" | "mobility" | "accessory" | "core" | "power" | "conditioning"; weeks: WeekPrescription[]; loadBox: boolean };
export type ProgramPair = { exercises: ProgramExercise[]; rest: string };
export type ProgramDay = { title: string; pairs: ProgramPair[] };
export type BasicProgram = {
  version: 1;
  block: number;
  title: string;
  goalLabel: string;
  summary: string;
  days: ProgramDay[];
  rules: string[];
  intensity: number[]; // planned main lift % per week, for the chart (week 1 = 100 = the tested top set)
};

const MOB_FOR: Partial<Record<Pattern, Pattern>> = {
  squat: "mob-ankle",
  hinge: "mob-hip",
  hpush: "mob-shoulder",
  vpush: "mob-tspine",
  vpull: "mob-shoulder",
  hpull: "mob-tspine",
  single: "mob-hip",
};

type Slot = Pattern;
// Each day: the main lift first, then two accessory pairs.
const TEMPLATES: Record<number, { title: string; main: Slot; b: [Slot, Slot]; c: [Slot, Slot] }[]> = {
  2: [
    { title: "Day 1, full body", main: "squat", b: ["hpush", "hpull"], c: ["hinge", "core"] },
    { title: "Day 2, full body", main: "hinge", b: ["vpull", "vpush"], c: ["single", "carry"] },
  ],
  3: [
    { title: "Day 1, full body, squat", main: "squat", b: ["hpush", "hpull"], c: ["single", "core"] },
    { title: "Day 2, full body, push and pull", main: "hpush", b: ["hinge", "vpull"], c: ["vpush", "carry"] },
    { title: "Day 3, full body, hinge", main: "hinge", b: ["single", "hpull"], c: ["vpush", "core"] },
  ],
  4: [
    { title: "Day 1, lower body, squat", main: "squat", b: ["hinge", "core"], c: ["single", "carry"] },
    { title: "Day 2, upper body, push", main: "hpush", b: ["hpull", "vpush"], c: ["vpull", "core"] },
    { title: "Day 3, lower body, hinge", main: "hinge", b: ["single", "core"], c: ["hinge", "carry"] },
    { title: "Day 4, upper body, pull", main: "vpull", b: ["vpush", "hpull"], c: ["hpush", "core"] },
  ],
};

function mainPlan(goals: BasicGoals): { reps: number; pct: number[]; sets: number[] } {
  const extra = goals.level === "experienced" ? 1 : 0;
  const less = goals.level === "new" ? 1 : 0;
  switch (goals.goal) {
    case "strength":
      return { reps: goals.level === "new" ? 6 : 5, pct: [100, 92.5, 97.5, 100], sets: [1, 4 + extra - less, 4 + extra - less, 1] };
    case "muscle":
      return { reps: 8, pct: [100, 90, 95, 100], sets: [1, 3 + extra, 4 + extra, 1] };
    case "athletic":
      return { reps: 5, pct: [100, 90, 95, 100], sets: [1, 4 - less, 4 + extra - less, 1] };
    default:
      return { reps: 8, pct: [100, 87.5, 92.5, 100], sets: [1, 3, 3 + extra, 1] };
  }
}

function accessoryWeeks(goals: BasicGoals, ex: Ex, isCore = false): WeekPrescription[] {
  const base = goals.goal === "strength" ? 8 : goals.goal === "muscle" ? 10 : 10;
  const sets = goals.level === "new" ? [2, 3, 3, 3] : [3, 3, 4, 4];
  const each = ex.each ? " each side" : "";
  if (ex.time) {
    const secs = [20, 25, 30, 35];
    return sets.map((s, i) => ({ sets: s, reps: `${secs[i]} seconds${each}`, load: isCore || goals.equipment === "bodyweight" ? "Hold it still" : "Heavy. Write the kg" }));
  }
  const reps = [base, base, base + 2, base + 2];
  if (isCore) return sets.map((s, i) => ({ sets: s, reps: `${reps[i] - 2}${each}`, load: "Slow and controlled" }));
  return sets.map((s, i) => ({ sets: s, reps: `${reps[i]}${each}`, load: goals.equipment === "bodyweight" ? "Bodyweight. Harder each week" : "Write the kg. Add a little each week" }));
}

function mobilityWeeks(ex: Ex, sets: number[]): WeekPrescription[] {
  const each = ex.each ? " each side" : "";
  return sets.map(s => ({ sets: Math.max(s, 2), reps: ex.time ? `30 seconds${each}` : `6 slow reps${each}`, load: "" }));
}

// The member's best recent set of 5 tells us roughly what each main lift can take.
const BEST_LINK: Record<string, { lift: "squat" | "bench" | "deadlift"; factor: number }> = {
  "Back squat": { lift: "squat", factor: 1 },
  "Front squat": { lift: "squat", factor: 0.82 },
  "Box squat": { lift: "squat", factor: 0.95 },
  "Zercher squat": { lift: "squat", factor: 0.8 },
  "Bench press": { lift: "bench", factor: 1 },
  "Close grip bench press": { lift: "bench", factor: 0.9 },
  "Trap bar deadlift": { lift: "deadlift", factor: 1.05 },
  "Conventional deadlift": { lift: "deadlift", factor: 1 },
  "Romanian deadlift": { lift: "deadlift", factor: 0.7 },
};

const REPS_ADJ: Record<number, number> = { 5: 1, 6: 0.97, 8: 0.92 };

function roundKg(kg: number) {
  return Math.round(kg / 2.5) * 2.5;
}

/** A guide weight for the week 1 top set, from the member's best set of 5. Null when we cannot tell. */
export function topSetGuideKg(goals: BasicGoals, exerciseName: string, reps: number): number | null {
  const link = BEST_LINK[exerciseName];
  const best = link ? goals.best?.[link.lift] : undefined;
  if (!link || !best || best <= 0) return null;
  return roundKg(best * link.factor * (REPS_ADJ[reps] ?? 0.92));
}

/**
 * What the member lifted last block: exercise name to best estimated 1RM (kg).
 * The next block uses it for kg targets in place of the numbers they typed.
 */
export type LoggedLifts = Record<string, number>;

/** Turns last block's logged lifts into a best set of 5 for squat, bench and deadlift. */
export function bestFromLogs(logged: LoggedLifts): Partial<Record<"squat" | "bench" | "deadlift", number>> {
  const out: Partial<Record<"squat" | "bench" | "deadlift", number>> = {};
  for (const [name, oneRm] of Object.entries(logged)) {
    const link = BEST_LINK[name];
    if (!link || !(oneRm > 0)) continue;
    // Epley backwards: the 5 rep max that gives this 1RM, then to the parent lift.
    const five = oneRm / (1 + 5 / 30) / link.factor;
    if (!out[link.lift] || five > out[link.lift]!) out[link.lift] = Math.round(five * 2) / 2;
  }
  return out;
}

/**
 * Top set kg from last block's 1RM on the same exercise. Their logged sets
 * already had reps left in the tank, so this is what they did for these reps,
 * plus 2.5% to start the new block a little heavier.
 */
export function topSetFromLogged(oneRm: number, reps: number): number {
  return roundKg((oneRm / (1 + reps / 30)) * 1.025);
}

function mainWeeks(goals: BasicGoals, ex: Ex, logged?: LoggedLifts): { weeks: WeekPrescription[]; loadBox: boolean } {
  const plan = mainPlan(goals);
  if (goals.season === "in") plan.sets = plan.sets.map((n, i) => (i === 1 || i === 2 ? Math.max(2, n - 1) : n));
  const each = ex.each ? " each side" : "";
  const loaded = Boolean(ex.loaded) && goals.equipment !== "bodyweight";
  if (!loaded) {
    // No bar to load: progress with reps and harder versions.
    const reps = goals.goal === "strength" || goals.goal === "athletic" ? [6, 8, 10, 12] : [8, 10, 12, 15];
    return {
      loadBox: goals.equipment !== "bodyweight",
      weeks: [0, 1, 2, 3].map(i => ({ sets: i === 0 ? 3 : 4, reps: `${reps[i]}${each}`, load: i === 3 ? "Test: as many good reps as you can on the last set. Write it down" : "Make it harder each week: more reps or a harder version" })),
    };
  }
  const leftInTank = goals.level === "new" || goals.age === "60+" ? 3 : 2;
  const fromLog = logged?.[ex.name];
  const guide = fromLog ? topSetFromLogged(fromLog, plan.reps) : topSetGuideKg(goals, ex.name, plan.reps);
  const guideText = guide ? (fromLog ? ` Last block says aim near ${guide} kg.` : ` Aim near ${guide} kg.`) : "";
  return {
    loadBox: true,
    weeks: plan.pct.map((pct, i) => {
      if (i === 0) {
        return {
          sets: 1,
          reps: `${plan.reps}${each}`,
          load: `Ramp up in 4 to 5 sets to a top set of ${plan.reps} with ${leftInTank} reps left in the tank.${guideText} Write the kg. This is your number`,
        };
      }
      if (i === 3) {
        return { sets: 1, reps: `${plan.reps}${each}`, load: `Test again: ramp to a top set of ${plan.reps}, ${leftInTank} left in the tank. Beat week 1` };
      }
      return { sets: plan.sets[i], reps: `${plan.reps}${each}`, load: `${pct}% of your week 1 number${guide ? `, about ${roundKg((guide * pct) / 100)} kg` : ""}` };
    }),
  };
}

export function boneFocus(goals: BasicGoals) {
  return goals.sex === "female" && (goals.stage === "perimenopause" || goals.stage === "menopause" || goals.age === "50-59" || goals.age === "60+");
}

function goalLabel(goals: BasicGoals) {
  return GOALS.find(g => g.id === goals.goal)?.label ?? "Train well";
}

/** Builds a 4 week program. block 1 is the first; each later block swaps exercises. */
export function buildProgram(goalsIn: BasicGoals, block = 1, previous?: BasicProgram | null, logged?: LoggedLifts): BasicProgram {
  const parsed = goalsSchema.parse(goalsIn);
  // Logged numbers beat typed ones: they are newer and real.
  const goals = logged ? { ...parsed, best: { ...parsed.best, ...bestFromLogs(logged) } } : parsed;
  // Names used in the last block are skipped where another option exists.
  const used = new Set<string>(previous ? programExerciseNames(previous) : []);
  // Main lifts first, so a day's main lift is never taken by another day's accessory.
  const mains = TEMPLATES[goals.days].map(t => pick(t.main, goals, block, used, true));
  const days: ProgramDay[] = TEMPLATES[goals.days].map((t, dayIndex) => {
    const pairs: ProgramPair[] = [];
    let letter = "A".charCodeAt(0);
    const code = () => String.fromCharCode(letter);

    const minutes = goals.minutes ?? 60;
    // Power primer for athletes, when there is time.
    if (goals.goal === "athletic" && minutes >= 45) {
      const p = pick("power", goals, block, used);
      const mob = pick("mob-hip", goals, block, new Set());
      pairs.push({
        rest: "Rest 60 seconds after the pair",
        exercises: [
          { code: `${code()}1`, name: p.name, role: "power", loadBox: false, weeks: [3, 3, 4, 4].map(s => ({ sets: s, reps: p.each ? "3 each side" : "3", load: "Fast and crisp. Full rest" })) },
          { code: `${code()}2`, name: mob.name, role: "mobility", loadBox: false, weeks: mobilityWeeks(mob, [3, 3, 4, 4]) },
        ],
      });
      letter++;
    }

    // Main lift with its mobility pair.
    const main = mains[dayIndex];
    const mw = mainWeeks(goals, main, logged);
    const mob = pick(MOB_FOR[t.main] ?? "mob-hip", goals, block, new Set());
    pairs.push({
      rest: goals.goal === "strength" ? "Rest 2 to 3 minutes after the pair" : "Rest 90 seconds after the pair",
      exercises: [
        { code: `${code()}1`, name: main.name, role: "main", loadBox: mw.loadBox, weeks: mw.weeks },
        { code: `${code()}2`, name: mob.name, role: "mobility", loadBox: false, weeks: mobilityWeeks(mob, mw.weeks.map(w => w.sets)) },
      ],
    });
    letter++;

    // 30 minutes: main lift and one pair. 75 minutes: one more pair.
    const slots: [Slot, Slot][] = minutes <= 30 ? [t.b] : minutes >= 75 ? [t.b, t.c, ["vpull", "core"]] : [t.b, t.c];
    for (const slot of slots) {
      const ex = slot.map(p => pick(p, goals, block, used));
      pairs.push({
        rest: "Rest 60 to 90 seconds after the pair",
        exercises: ex.map((e, i) => ({
          code: `${code()}${i + 1}`,
          name: e.name,
          role: slot[i] === "core" ? "core" : "accessory",
          loadBox: goals.equipment !== "bodyweight" && !(e.time && !e.loaded) && slot[i] !== "core",
          weeks: accessoryWeeks(goals, e, slot[i] === "core"),
        })),
      });
      letter++;
    }

    // Bone loading on day 1 for women in perimenopause or after menopause, and women 50 and over.
    if (dayIndex === 0 && boneFocus(goals) && minutes >= 45) {
      const b = pick("bone", goals, block, used);
      const carry = pick("carry", goals, block, used);
      pairs.push({
        rest: "Rest 60 seconds after the pair",
        exercises: [
          { code: `${code()}1`, name: b.name, role: "accessory", loadBox: false, weeks: [3, 3, 4, 4].map(n => ({ sets: n, reps: "10", load: "Short and sharp. Land softly" })) },
          { code: `${code()}2`, name: carry.name, role: "accessory", loadBox: goals.equipment !== "bodyweight", weeks: accessoryWeeks(goals, carry) },
        ],
      });
      letter++;
    }

    // Conditioning finisher for fat loss. Not in season, and only when there is time.
    if ((goals.goal === "fat-loss" || (goals.goal === "general" && goals.days <= 3)) && goals.season !== "in" && minutes >= 60) {
      const c1 = pick("conditioning", goals, block, used);
      const c2 = pick("conditioning", goals, block, used);
      const rounds = goals.level === "new" ? [3, 4, 4, 5] : [4, 5, 6, 6];
      pairs.push({
        rest: "No rest between the two. Rest 60 seconds after the pair",
        exercises: [c1, c2].map((e, i) => ({
          code: `${code()}${i + 1}`,
          name: e.name,
          role: "conditioning" as const,
          loadBox: false,
          weeks: rounds.map(r => ({ sets: r, reps: e.time ? "20 seconds hard" : e.each ? "8 each side" : "10", load: "Hard but steady" })),
        })),
      });
    }

    return { title: t.title, pairs };
  });

  const plan = mainPlan(goals);
  const limitWords = goals.limits.map(l => LIMITS.find(x => x.id === l)?.label.toLowerCase()).join(", ");
  const rules = [
    "Do the exercises in pairs: A1, then A2, then rest. Repeat for all the sets, then move to B.",
    "Week 1 sets your number on the first lift of each day. Ramp up slowly, stop with reps left in the tank, and write the kg in the box.",
    "Weeks 2 and 3 use a percentage of that number. Work it out once, write it in the box, lift it.",
    "Week 4 tests again. Beat week 1 and you have got stronger. Write both numbers in your check in.",
    "All loads in kg. If a set looks ugly, take weight off.",
    goals.limits.length
      ? `You told me to work around: ${limitWords}${goals.injuryNote ? ` (${goals.injuryNote})` : ""}. The exercises are picked for that. Pain above 3 out of 10 means stop that exercise.`
      : "Pain above 3 out of 10 means stop that exercise.",
    ...(goals.season === "in" ? ["In season: do the hardest session at least 48 hours before a game. In a week with two games, drop one session."] : []),
    ...(boneFocus(goals) ? ["Day 1 has a bone loading pair. Short, sharp landings and heavy carries are what bones respond to. Keep them in."] : []),
    ...(goals.dislikes ? [`You told me you do not like: ${goals.dislikes}. Those are left out where there is another option.`] : []),
    "Your next program arrives in 4 weeks with new exercises. Before it does, I ask how this one went.",
  ];

  const daysWord = `${goals.days} days a week`;
  const equipWord = EQUIPMENT.find(e => e.id === goals.equipment)?.label.toLowerCase() ?? "";
  return {
    version: 1,
    block,
    title: `${goalLabel(goals)}. Block ${block}.`,
    goalLabel: goalLabel(goals),
    summary: `4 weeks, ${daysWord}, about ${goals.minutes ?? 60} minutes a session, built for ${equipWord}.${goals.sport ? ` Made with ${goals.sport} in mind${goals.season === "in" ? ", in season" : ""}.` : ""}`,
    days,
    rules,
    intensity: plan.pct,
  };
}
