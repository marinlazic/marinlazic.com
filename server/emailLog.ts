// Records every email the site sends, so the dashboard can show who got
// what and when. Never throws: a logging failure must not stop an email.
import { getDb } from "./db";
import { emailLog } from "../drizzle/schema";

export type EmailKind =
  | "assessment_results"
  | "assessment_reminder"
  | "enquiry_confirmation"
  | "application_confirmation"
  | "purchase_confirmation"
  | "member_welcome"
  | "coaching_welcome"
  | "coaching_intake_received"
  | "app_welcome"
  | "app_intake_received"
  | "app_ready"
  | "member_login"
  | "member_program"
  | "member_checkin"
  | "member_weekly"
  | "member_report"
  | "guide_delivery"
  | "program_report"
  | "program_rewrite_paid"
  | "gift_thank_you"
  | "gift_christmas"
  | "gift_welcome"
  | "gift_reminder"
  | "gift_program_redeemed"
  | "owner_application"
  | "owner_assessment"
  | "owner_lead"
  | "owner_alert";

export const EMAIL_KIND_LABELS: Record<EmailKind, string> = {
  assessment_results: "Assessment results",
  assessment_reminder: "Finish your assessment reminder",
  enquiry_confirmation: "Enquiry confirmation",
  application_confirmation: "Application confirmation",
  purchase_confirmation: "Purchase confirmation",
  member_welcome: "Subscription welcome",
  coaching_welcome: "1:1 coaching welcome",
  coaching_intake_received: "1:1 coaching answers received",
  app_welcome: "App plan welcome",
  app_intake_received: "App plan program pick received",
  app_ready: "App plan set up in Bridge",
  member_login: "Member sign in link",
  member_program: "Basic program ready",
  member_checkin: "Basic week 4 check in",
  member_weekly: "Basic weekly progress",
  member_report: "Basic end of block report",
  guide_delivery: "Recovery Guide sent",
  program_report: "Program check report",
  program_rewrite_paid: "Program rewrite paid",
  gift_thank_you: "Gift voucher thank you (buyer)",
  gift_christmas: "Gift voucher on Christmas morning",
  gift_welcome: "Gift voucher welcome, how to activate",
  gift_reminder: "Gift voucher reminder",
  gift_program_redeemed: "Gift program activated",
  owner_application: "New application (to Marin)",
  owner_assessment: "New assessment (to Marin)",
  owner_lead: "New lead (to Marin)",
  owner_alert: "Site alert (to Marin)",
};

export async function recordEmail(entry: {
  to: string;
  kind: EmailKind;
  subject: string;
  providerId?: string | null;
  ok: boolean;
  error?: unknown;
}): Promise<void> {
  try {
    const d = await getDb();
    if (!d) return;
    await d.insert(emailLog).values({
      toEmail: entry.to.slice(0, 320),
      kind: entry.kind,
      subject: entry.subject.slice(0, 300),
      providerId: entry.providerId ?? null,
      status: entry.ok ? "sent" : "failed",
      error: entry.ok ? null : String(entry.error ?? "unknown").slice(0, 2000),
    });
  } catch (err) {
    console.warn("[EmailLog] Could not record email:", err);
  }
}
