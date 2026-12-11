// What happens after the assessment, Daniel Priestley style:
// a short results email that asks 5 questions (reply by email), and a last PDF
// page with three choices. Each choice in the PDF is a link through
// /go/<choice>?r=<report token>, so Marin gets an alert and Kit gets a tag
// before the person lands where they chose. No calls anywhere.

import type { Express, Request, Response } from "express";
import { calculateScores as calculateSharedScores, type CategoryScore } from "@shared/assessment";
import { getAssessmentReportByToken } from "./db";
import { DEFAULT_OWNER, notifyOwner } from "./_core/notification";
import { kitOnNextStepClick } from "./kit";
import { isTestEmail } from "../shared/testData";
import { isBotUa } from "./botFilter";

export const SITE = "https://www.marinlazic.com";

export type NextChoice = "coaching" | "basic" | "question";

export const NEXT_CHOICES: Record<NextChoice, { label: string; kitTag: string; alert: string }> = {
  coaching: { label: "1:1 online coaching", kitTag: "clicked-coaching", alert: "clicked 1:1 coaching" },
  basic: { label: "Basic, a program built from your goals", kitTag: "clicked-basic", alert: "clicked Basic" },
  question: { label: "Ask me a question first", kitTag: "clicked-question", alert: "clicked Ask a question" },
};

export function isNextChoice(v: string): v is NextChoice {
  return v === "coaching" || v === "basic" || v === "question";
}

/** The tracked link for a choice in the PDF. Without a report token it goes straight to the page. */
export function nextStepUrl(choice: NextChoice, reportToken?: string): string {
  if (!reportToken) return destination(choice, "");
  return `${SITE}/go/${choice}?r=${encodeURIComponent(reportToken)}`;
}

/** Where a choice lands. */
export function destination(choice: NextChoice, email: string): string {
  if (choice === "coaching") return `${SITE}/coaching/start${email ? `?email=${encodeURIComponent(email)}` : ""}`;
  if (choice === "basic") return `${SITE}/pricing#basic`;
  return `mailto:${DEFAULT_OWNER}?subject=${encodeURIComponent("A question about my assessment")}`;
}

const ROLE: Record<string, string> = {
  executive: "a CEO or founder",
  entrepreneur: "a business owner",
  "senior-leader": "a senior leader",
  professional: "a professional",
  athlete: "a competitive athlete",
};

const DAYS: Record<string, string> = {
  "0-1": "0 to 1 days",
  "2": "2 days",
  "3": "3 days",
  "4-5": "4 to 5 days",
  "6+": "6 or more days",
};

/** Question 1, written from their answers. */
export function firstQuestion(answers: Record<string, unknown>): string {
  const role = ROLE[String(answers.occupation ?? "")];
  const days = DAYS[String(answers["training-frequency"] ?? "")];
  const told = role && days ? `You told me you're ${role} training ${days} a week. ` : role ? `You told me you're ${role}. ` : days ? `You train ${days} a week. ` : "";
  return `${told}What do you train for, and what does a normal week look like?`;
}

export const OTHER_QUESTIONS = [
  "What result do you want in the next 90 days?",
  "What's the main thing stopping you?",
  "Which kind of help would suit you best? (do it yourself, done with you, or done for you)",
  "Anything else I should know?",
];

export function scoreSummary(answers: Record<string, unknown>): { overallPct: number; best?: CategoryScore; worst?: CategoryScore } {
  const { categories, overallPct } = calculateSharedScores(answers);
  const sorted = [...categories].sort((a, b) => a.percentage - b.percentage);
  return { overallPct, worst: sorted[0], best: sorted[sorted.length - 1] };
}

// ─── The click ──────────────────────────────────────────

const seen = new Map<string, number>();
const ALERT_EVERY_MS = 6 * 60 * 60 * 1000;

function alertOnce(key: string): boolean {
  const now = Date.now();
  const last = seen.get(key);
  if (last && now - last < ALERT_EVERY_MS) return false;
  seen.set(key, now);
  if (seen.size > 5000) seen.clear();
  return true;
}

export async function handleNextStepClick(choice: NextChoice, token: string, userAgent: string): Promise<string> {
  const report = token ? await getAssessmentReportByToken(token).catch(() => null) : null;
  if (!report) return destination(choice, "");
  const email = report.email;
  if (!isTestEmail(email) && !isBotUa(userAgent) && alertOnce(`${token}|${choice}`)) {
    const c = NEXT_CHOICES[choice];
    const scores = report.scores as { overallPct?: number; categories?: CategoryScore[] } | null;
    const worst = scores?.categories?.length ? [...scores.categories].sort((a, b) => a.percentage - b.percentage)[0] : undefined;
    notifyOwner({
      title: `${report.name || email} ${c.alert}`,
      content: `Name: ${report.name || "N/A"}\nEmail: ${email}\nChose: ${c.label}\nScore: ${scores?.overallPct ?? "-"}\nWeakest area: ${worst ? `${worst.name} (${worst.percentage})` : "-"}\nAssessment: ${new Date(report.createdAt).toISOString().slice(0, 10)}\n\nThey clicked this on the last page of their PDF report.`,
    }).catch(e => console.warn("[NextStep] Alert failed:", e));
    kitOnNextStepClick(email, c.kitTag, report.name?.split(" ")[0]);
  }
  return destination(choice, email);
}

export function registerNextStepRoutes(app: Express) {
  app.get("/go/:choice", async (req: Request, res: Response) => {
    const choice = String(req.params.choice);
    if (!isNextChoice(choice)) return res.redirect(302, "/");
    const token = typeof req.query.r === "string" ? req.query.r.slice(0, 80) : "";
    res.setHeader("X-Robots-Tag", "noindex");
    res.setHeader("Cache-Control", "no-store");
    try {
      res.redirect(302, await handleNextStepClick(choice, token, String(req.headers["user-agent"] || "")));
    } catch (e) {
      console.warn("[NextStep] Click failed:", e);
      res.redirect(302, destination(choice, ""));
    }
  });
}
