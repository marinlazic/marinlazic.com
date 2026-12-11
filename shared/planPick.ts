// "Which fits you?" on the assessment results page: the four ways to train,
// which one fits the answers best, and what the person picked.
export const PLAN_PICKS = ["basic", "app", "coaching", "enterprise", "unsure"] as const;
export type PlanPick = (typeof PLAN_PICKS)[number];

/** Short label used in alerts, lead notes and the dashboard. Prices in AUD. */
export const PLAN_PICK_LABEL: Record<PlanPick, string> = {
  basic: "Basic, $39 a month",
  app: "Programs in the app, $69 a month",
  coaching: "1:1 coaching, $1,500 a month",
  enterprise: "Enterprise, by quote",
  unsure: "Not sure yet",
};

/** The lead tag for a pick, e.g. "plan:coaching". One per lead. */
export const planTag = (p: PlanPick) => `plan:${p}`;

/** Swaps any earlier plan tag for the new one. */
export function withPlanTag(tags: string[] | null | undefined, p: PlanPick): string[] {
  return [...(tags ?? []).filter(t => !t.startsWith("plan:")), planTag(p)];
}

/** Which of the four fits the answers best. */
export function bestFit(answers: Record<string, string | string[] | undefined>): Exclude<PlanPick, "unsure"> {
  const help = answers["help-type"];
  const commitment = answers["commitment"];
  const occupation = answers["occupation"];
  if (help === "one-to-one") return "coaching";
  if (help === "program") return "basic";
  if (help === "group") return "app";
  const ready = commitment === "ready" || commitment === "all-in";
  if (ready && (occupation === "executive" || occupation === "entrepreneur")) return "coaching";
  return "basic";
}
