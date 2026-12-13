// One next step for one person, worked out from their quiz answers. The
// results page and the results email both use it, so they always agree.
//
// The rule, in order:
// 1. Asked for 1:1 coaching: coaching.
// 2. An athlete: the program for their sport. Water polo has two, picked by
//    goal. A sport with no program: the library.
// 3. Not an athlete, ready to start and did not ask for a program: coaching.
// 4. Everyone else: the program for their role.
// Coaching always names the matching program as the smaller second step, and
// a program always names coaching.
import { findProgram, type Program } from "./programs";

type Answers = Record<string, unknown>;

/** Sport answer to program. Water polo is picked by goal in pickOffer. */
export const SPORT_PROGRAM: Record<string, string> = {
  swimming: "strength-for-swimmers",
  running: "strength-for-runners",
  tennis: "strength-for-tennis-players",
  golf: "strength-for-golfers",
  boxing: "strength-for-boxing",
  snow: "ski-and-snowboard-pre-season",
};

export type Offer = {
  kind: "coaching" | "program" | "library";
  /** The named program: the offer itself, or the second step under coaching. */
  program?: Program;
  /** Why this was picked, in the person's own answers. */
  why: string;
};

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** The program that fits the person, or none when there is no fit. */
export function matchProgram(answers: Answers): Program | undefined {
  const occupation = str(answers.occupation);
  if (occupation === "athlete") {
    const sport = str(answers.sport);
    if (sport === "water-polo") {
      return findProgram(str(answers["primary-goal"]) === "strength" ? "water-polo-hypertrophy" : "water-polo-max-strength-and-power");
    }
    return SPORT_PROGRAM[sport] ? findProgram(SPORT_PROGRAM[sport]) : undefined;
  }
  return findProgram(occupation === "executive" || occupation === "entrepreneur" ? "leader-performance-program" : "the-corporate-athlete");
}

export function pickOffer(answers: Answers): Offer {
  const occupation = str(answers.occupation);
  const help = str(answers["help-type"]);
  const commitment = str(answers.commitment);
  const program = matchProgram(answers);
  const ready = commitment === "ready" || commitment === "all-in";

  if (help === "one-to-one") {
    return { kind: "coaching", program, why: "You said 1:1 coaching would suit you best." };
  }
  if (occupation === "athlete") {
    if (program) return { kind: "program", program, why: "You said you are an athlete. This is the program for your sport." };
    return { kind: "library", why: "You said you are an athlete. These are the programs by sport." };
  }
  if (ready && help !== "program") {
    return { kind: "coaching", program, why: "You said you are ready to start." };
  }
  if (program) {
    return {
      kind: "program",
      program,
      why: help === "program" ? "You said a program would suit you best." : "This is the program that fits your answers.",
    };
  }
  return { kind: "library", why: "These are the programs." };
}
