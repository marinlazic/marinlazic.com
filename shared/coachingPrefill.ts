// People who already did the assessment should not answer the same things
// again in the 1:1 start questions. This turns their assessment answers into
// a head start on the form. Pure, so the client, server and tests share it.

import { QUESTIONS } from "./assessment";
import type { Intake } from "./coaching";

const label = (questionId: string, value: unknown): string => {
  const q = QUESTIONS.find(x => x.id === questionId);
  const opt = q?.options?.find(o => o.value === value);
  return opt?.label ?? "";
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Days a week from the assessment's training frequency answer. */
const DAYS: Record<string, number> = { "0-1": 2, "2": 2, "3": 3, "4-5": 4, "6+": 5 };

/** The start answers we can fill from an assessment. Only what they told us. */
export function prefillFromAssessment(answers: Record<string, unknown> | null | undefined): Partial<Intake> {
  if (!answers) return {};
  const out: Partial<Intake> = {};

  const name = str(answers.name);
  if (name) out.name = name;

  const sport = answers.sport && answers.sport !== "other" ? label("sport", answers.sport) : "";
  const types = Array.isArray(answers["training-type"])
    ? (answers["training-type"] as unknown[]).map(v => label("training-type", v)).filter(Boolean)
    : [];
  if (sport || types.length) out.sport = sport || types.join(", ");

  const goal = [label("primary-goal", answers["primary-goal"]), str(answers["goals-detail"])].filter(Boolean).join(". ");
  if (goal) out.goal = goal;

  const days = DAYS[str(answers["training-frequency"])];
  if (days) out.daysPerWeek = days;

  const history = [str(answers["training-history"]), str(answers["tried-before"]) && `Tried before: ${str(answers["tried-before"])}`]
    .filter(Boolean)
    .join("\n");
  if (history) out.otherTraining = history;

  const injury = answers["current-injuries"];
  const injuryDetail = str(answers["injury-detail"]);
  if (injury && injury !== "none") out.injuriesNow = [label("current-injuries", injury), injuryDetail].filter(Boolean).join(". ");
  else if (injuryDetail) out.injuriesPast = injuryDetail;

  if (answers["has-whoop"] === "yes") out.wearable = "WHOOP";
  else if (answers["has-whoop"] === "no") out.wearable = "None";

  const numbers = [
    answers["resting-heart-rate"] ? `Resting heart rate ${answers["resting-heart-rate"]}` : "",
    answers.hrv ? `HRV ${answers.hrv}` : "",
  ].filter(Boolean).join(", ");
  if (numbers) out.numbers = numbers;

  return out;
}

/** How many start questions the assessment already answered, for the page. */
export function prefilledCount(p: Partial<Intake>): number {
  return Object.values(p).filter(v => v !== undefined && v !== "").length;
}
