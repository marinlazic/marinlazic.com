import { Resend } from "resend";
import { APP_SETUP_TIME, APP_STEPS, BRIDGE_ANDROID_URL, BRIDGE_IOS_URL } from "../shared/appPlan";
import { ENV } from "./_core/env";
import { generateAssessmentPDF } from "./pdf";
import { firstQuestion, OTHER_QUESTIONS, scoreSummary } from "./nextStep";
import { recordEmail, type EmailKind } from "./emailLog";
import { isTestEmail } from "../shared/testData";
import { RECOVERY_GUIDE } from "../shared/recoveryGuide";
import { CHECK_TITLE, GROUND_SETS, MOVEMENT_LABEL, PLANES, PLANE_LABEL, PLANE_SETS, STATUS_LABEL, checkCount, type CheckId, type Report as ProgramReport } from "../shared/programCheck";

let resendClient: Resend | null = null;


// Every send goes through here so the dashboard can list what was sent.
async function sendLogged(resend: Resend, kind: EmailKind, payload: Parameters<Resend["emails"]["send"]>[0]) {
  const to = Array.isArray(payload.to) ? payload.to[0] : payload.to;
  const subject = payload.subject ?? "";
  try {
    const result = await resend.emails.send(payload);
    await recordEmail({ to, kind, subject, providerId: result.data?.id, ok: !result.error, error: result.error?.message });
    return result;
  } catch (err) {
    await recordEmail({ to, kind, subject, ok: false, error: err });
    throw err;
  }
}

function getResendClient(): Resend {
  if (!resendClient) {
    if (!ENV.resendApiKey) {
      throw new Error("RESEND_API_KEY is not configured");
    }
    resendClient = new Resend(ENV.resendApiKey);
  }
  return resendClient;
}

// ─── Site look ──────────────────────────────────────────
// Every email uses the same colours and type as marinlazic.com
// (client/src/index.css) and the PDF report (server/pdf.ts): ivory paper, ink
// type, oat cards, hairlines, an ink button. Email clients that cannot load
// DM Sans or Inter fall back to Helvetica or Arial.
const PAPER = "#FAF9F5";
const INK = "#141413";
const BODY = "#3D3D3A";
const MUTE = "#5E5D59";
const OAT = "#F0EEE6";
const LINE = "#DDDBD0";
const HEAD_FONT = "'DM Sans','Inter',Helvetica,Arial,sans-serif";
const BODY_FONT = "'Inter',Helvetica,Arial,sans-serif";
const P_STYLE = `color:${BODY}; font-size:16px; line-height:1.6; margin:0 0 16px 0; font-family:${BODY_FONT};`;

const esc = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** The site's main button: ink, rounded, sentence case, an arrow. */
function emailButton(label: string, href: string): string {
  return `<a href="${href}" style="display:inline-block; background-color:${INK}; color:${PAPER}; font-size:15px; font-weight:500; line-height:1; text-decoration:none; padding:15px 24px; border-radius:8px; font-family:${BODY_FONT};">${label} &rarr;</a>`;
}

/** An oat card, the same block the site uses for an offer or a note. */
function emailCard(inner: string): string {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:${OAT}; border-radius:12px;"><tr><td style="padding:26px 26px 28px 26px;">${inner}</td></tr></table>`;
}

/** A small label over a block of text, for the notes Marin receives. */
function emailNote(label: string, text: string): string {
  return `<div style="margin:16px 0 0 0;">${emailCard(
    `<p style="color:${MUTE}; font-size:13px; font-weight:500; margin:0 0 6px 0; font-family:${BODY_FONT};">${label}</p><p style="color:${INK}; font-size:15px; line-height:1.6; margin:0; font-family:${BODY_FONT};">${text}</p>`,
  )}</div>`;
}

/** Label and value rows with hairlines, like the detail rows on the site. */
function emailRows(rows: Array<[string, string] | null | false | "">): string {
  const cells = rows
    .filter((r): r is [string, string] => Array.isArray(r))
    .map(
      ([k, v]) =>
        `<tr><td style="padding:11px 16px 11px 0; border-top:1px solid ${LINE}; color:${MUTE}; font-size:13px; width:140px; vertical-align:top; font-family:${BODY_FONT};">${k}</td><td style="padding:11px 0; border-top:1px solid ${LINE}; color:${INK}; font-size:15px; font-family:${BODY_FONT};">${v}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="border-collapse:collapse; border-bottom:1px solid ${LINE};">${cells}</table>`;
}

/**
 * The frame every email shares: the Marin Lazic wordmark with a short label,
 * a hairline, the content, then a quiet footer.
 */
function emailShell(opts: { title: string; label?: string; content: string; footer?: string }): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <title>${opts.title}</title>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@500;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0; padding:0; background-color:${PAPER}; font-family:${BODY_FONT};">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:${PAPER};">
    <tr>
      <td align="center" style="padding:28px 16px 40px 16px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="width:100%; max-width:600px; background-color:${PAPER};">
          <tr>
            <td style="padding:0 8px 16px 8px; border-bottom:1px solid ${LINE};">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%"><tr>
                <td style="font-family:${HEAD_FONT}; font-size:19px; font-weight:700; color:${INK}; letter-spacing:-0.2px;">Marin Lazic<span style="color:#FF5A36;">.</span></td>
                <td align="right" style="font-family:${BODY_FONT}; font-size:13px; font-weight:500; color:${MUTE};">${opts.label ?? ""}</td>
              </tr></table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 8px 0 8px;">
              ${opts.content}
            </td>
          </tr>
          <tr>
            <td style="padding:36px 8px 0 8px;">
              <p style="border-top:1px solid ${LINE}; padding-top:16px; color:${MUTE}; font-size:13px; line-height:1.5; margin:0; font-family:${BODY_FONT};">${opts.footer ?? "Marin Lazic | Health &amp; Performance Coach"} | <a href="https://www.marinlazic.com" style="color:${MUTE}; text-decoration:underline;">marinlazic.com</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

const greeting = (firstName: string) =>
  `<p style="color:${INK}; font-size:26px; font-weight:700; line-height:1.15; letter-spacing:-0.4px; margin:0 0 18px 0; font-family:${HEAD_FONT};">Hi ${esc(firstName)},</p>`;

// ─── Markdown to HTML Converter ─────────────────────────
function markdownToHtml(md: string): string {
  let html = md;

  // Headers
  html = html.replace(/^### (.+)$/gm, `<h3 style="color:${INK}; font-size:19px; font-weight:700; line-height:1.25; letter-spacing:-0.2px; margin:28px 0 10px 0; font-family:${HEAD_FONT};">$1</h3>`);
  html = html.replace(/^## (.+)$/gm, `<h2 style="color:${INK}; font-size:24px; font-weight:700; line-height:1.2; letter-spacing:-0.4px; margin:32px 0 14px 0; font-family:${HEAD_FONT};">$1</h2>`);

  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, `<strong style="color:${INK};">$1</strong>`);

  // Italic
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Blockquotes
  html = html.replace(/^> (.+)$/gm, `<blockquote style="background-color:${OAT}; border-radius:8px; padding:14px 18px; margin:16px 0; color:${INK}; font-size:16px; line-height:1.55; font-family:${BODY_FONT};">$1</blockquote>`);

  // Unordered lists
  html = html.replace(/^- (.+)$/gm, `<li style="margin:6px 0; color:${BODY}; font-size:16px; line-height:1.55; font-family:${BODY_FONT};">$1</li>`);
  html = html.replace(/(<li[^>]*>.*<\/li>\n?)+/g, (match) => `<ul style="padding-left:20px; margin:12px 0;">${match}</ul>`);

  // Paragraphs (lines that are not already wrapped in HTML tags)
  html = html.replace(/^(?!<[hublq])((?!<).+)$/gm, `<p style="color:${BODY}; font-size:16px; line-height:1.6; margin:10px 0; font-family:${BODY_FONT};">$1</p>`);

  // Clean up empty paragraphs
  html = html.replace(/<p[^>]*>\s*<\/p>/g, '');

  return html;
}

// ─── Build Assessment Results Email HTML ────────────────
// The results email: short, Daniel Priestley style. The score, the one area to
// work on, the report, then 5 questions to reply to. The analysis itself lives
// in the PDF and on the report page, not in the email.
export function buildAssessmentEmailHtml(name: string, answers: Record<string, unknown> | undefined, hasPdf: boolean = false, reportUrl?: string): string {
  const firstName = name.split(" ")[0] || "there";
  const a = answers ?? {};
  const hasScores = Object.keys(a).length > 0;
  const { overallPct, best, worst } = hasScores ? scoreSummary(a) : { overallPct: 0, best: undefined, worst: undefined };
  const scoreLine = hasScores
    ? `You scored ${overallPct} out of 100.${best ? ` Your strongest area is ${escHtml(best.name.toLowerCase())} (${best.percentage}).` : ""}${worst && worst !== best ? ` Your weakest is ${escHtml(worst.name.toLowerCase())} (${worst.percentage}), so that's where your next gains are.` : ""}`
    : "Thanks for doing my assessment.";
  const online = reportUrl ? `<a href="${reportUrl}" style="color:${INK}; font-weight:600; text-decoration:underline;">view it online</a>` : "";
  const reportLine = hasPdf
    ? `Your full report is attached as a PDF${online ? `, or ${online}` : ""}. The last page shows the ways I can help.`
    : online
      ? `Your full report is ready: ${online}.`
      : "";
  const questions = [firstQuestion(a), ...OTHER_QUESTIONS]
    .map((q, i) => `<p style="${P_STYLE} margin:0 0 10px 0;">${i + 1}. ${escHtml(q)}</p>`)
    .join("");

  return emailShell({
    title: "Your assessment results",
    content: `${greeting(firstName)}
              <p style="${P_STYLE}">${scoreLine}</p>
              <p style="${P_STYLE}">Your report uses the same framework I use with Olympic athletes.</p>
              ${reportLine ? `<p style="${P_STYLE}">${reportLine}</p>` : ""}
              <p style="${P_STYLE}">Before I suggest anything, I'd like to know a bit more. Reply with a short answer to each:</p>
              ${questions}
              <p style="${P_STYLE} margin:16px 0 0 0;">Once I have your answers, I'll tell you exactly what I'd do and what it costs.</p>
              <p style="${P_STYLE} margin:26px 0 0 0;">Marin</p>`,
  });
}

function escHtml(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** "Your score: 63 out of 100", or a plain subject when there are no answers. */
export function resultsSubject(answers?: Record<string, unknown>): string {
  if (!answers || Object.keys(answers).length === 0) return "Your assessment results";
  return `Your score: ${scoreSummary(answers).overallPct} out of 100`;
}

// ─── Send Assessment Results Email ──────────────────────
export async function sendAssessmentResultsEmail(params: {
  email: string;
  name: string;
  analysis: string;
  answers?: Record<string, unknown>;
  /** Already generated PDF. When absent one is generated from the answers. */
  pdfBuffer?: Buffer;
  /** Link to the saved report page, shown near the top of the email. */
  reportUrl?: string;
  /** The saved report's token, for the tracked choices in the PDF. */
  reportToken?: string;
}): Promise<boolean> {
  const { email, name, analysis, answers, reportUrl } = params;

  if (!email) {
    console.warn("[Email] No email address provided, skipping email send");
    return false;
  }

  if (!ENV.resendApiKey) {
    console.warn("[Email] RESEND_API_KEY not configured, skipping email send");
    return false;
  }

  try {
    const resend = getResendClient();
    // Generate PDF first so we know whether to say "attached" or "below"
    let hasPdf = false;

    // Always send from results@marinlazic.com
    const senderEmail = "Marin Lazic <results@marinlazic.com>";

    // Generate PDF attachment if answers are provided
    let attachments: Array<{ filename: string; content: Buffer; contentType: string }> | undefined;

    if (params.pdfBuffer || (answers && Object.keys(answers).length > 0)) {
      try {
        const pdfBuffer =
          params.pdfBuffer ??
          (await generateAssessmentPDF({
            name: name || "Your Results",
            analysis,
            answers: answers ?? {},
            reportToken: params.reportToken,
          }));

        attachments = [
          {
            filename: "ML-Performance-Assessment.pdf",
            content: pdfBuffer,
            contentType: "application/pdf",
          },
        ];

        hasPdf = true;
        console.log("[Email] PDF generated successfully, size:", pdfBuffer.length, "bytes");
      } catch (pdfErr) {
        console.error("[Email] PDF generation failed, sending email without attachment:", pdfErr);
        // Continue sending email without PDF — don't block the email
      }
    }

    // Build HTML after PDF attempt so we know whether to say "attached" or "below"
    const html = buildAssessmentEmailHtml(name || "there", answers, hasPdf, reportUrl);

    const emailPayload: {
      from: string;
      to: string[];
      subject: string;
      html: string;
      attachments?: Array<{ filename: string; content: Buffer; contentType: string }>;
    } = {
      from: senderEmail,
      to: [email],
      subject: resultsSubject(answers),
      html,
    };

    if (attachments) {
      emailPayload.attachments = attachments;
    }

    const { data, error } = await sendLogged(resend, "assessment_results", emailPayload);

    if (error) {
      console.error("[Email] Resend API error:", error);
      return false;
    }

    console.log("[Email] Assessment results sent to", email, "id:", data?.id, attachments ? "(with PDF)" : "(no PDF)");
    return true;
  } catch (err) {
    console.error("[Email] Failed to send assessment results:", err);
    return false;
  }
}

// ─── Send Application Notification Email to Owner ──────
export async function sendApplicationNotificationEmail(params: {
  applicantName: string;
  applicantEmail: string;
  q1_90day_goal: string;
  q2_obstacle: string;
  q3_investment: string;
  q4_anything_else?: string | null;
  assessmentScore?: number;
  weakestArea?: string;
  primaryGoal?: string;
}): Promise<boolean> {
  if (isTestEmail(params.applicantEmail)) return true; // smoke test: Marin is not alerted
  if (!ENV.resendApiKey) {
    console.warn("[Email] RESEND_API_KEY not configured, skipping application notification");
    return false;
  }

  try {
    const resend = getResendClient();
    const investmentLabel = params.q3_investment === "yes" ? "Yes, ready to invest" : params.q3_investment === "questions" ? "Yes, but has questions" : "Not yet";

    const html = emailShell({
      title: "New coaching application",
      label: "New coaching application",
      footer: "Reply directly to this email to respond to the applicant",
      content: `<h2 style="color:${INK}; margin:0 0 20px 0; font-size:26px; line-height:1.15; letter-spacing:-0.4px; font-family:${HEAD_FONT};">Application from ${esc(params.applicantName)}</h2>
              ${emailRows([
                ["Email", esc(params.applicantEmail)],
                ["Investment", investmentLabel],
                params.assessmentScore ? ["Assessment Score", `<strong>${params.assessmentScore}%</strong>`] : null,
                params.primaryGoal ? ["Primary Goal", esc(params.primaryGoal)] : null,
                params.weakestArea ? ["Focus Area", esc(params.weakestArea)] : null,
              ])}
              ${emailNote("90 day goal", esc(params.q1_90day_goal))}
              ${emailNote("Biggest obstacle", esc(params.q2_obstacle))}
              ${params.q4_anything_else ? emailNote("Additional notes", esc(params.q4_anything_else)) : ""}`,
    });

    const { data, error } = await sendLogged(resend, "owner_application", {
      from: "Marin Lazic <results@marinlazic.com>",
      to: ["Marin@marinlazic.coach"],
      replyTo: params.applicantEmail,
      subject: `Coaching Application: ${params.applicantName}`,
      html,
    });

    if (error) {
      console.error("[Email] Application notification error:", error);
      return false;
    }

    console.log("[Email] Application notification sent, id:", data?.id, "reply-to:", params.applicantEmail);
    return true;
  } catch (err) {
    console.error("[Email] Failed to send application notification:", err);
    return false;
  }
}

// ─── Send Assessment Lead Notification Email to Owner ──────
export async function sendAssessmentNotificationEmail(params: {
  name: string;
  email: string;
  occupation: string;
  primaryGoal: string;
  commitment: string;
  wearable: string;
  goalsDetail: string;
  injuries: string;
  utmLine: string;
  scoreSummary: string;
}): Promise<boolean> {
  if (isTestEmail(params.email)) return true; // smoke test: Marin is not alerted
  if (!ENV.resendApiKey) {
    console.warn("[Email] RESEND_API_KEY not configured, skipping assessment notification");
    return false;
  }

  try {
    const resend = getResendClient();

    const html = emailShell({
      title: "New assessment completed",
      label: "New assessment completed",
      footer: "Reply directly to this email to respond to the lead",
      content: `<h2 style="color:${INK}; margin:0 0 20px 0; font-size:26px; line-height:1.15; letter-spacing:-0.4px; font-family:${HEAD_FONT};">New assessment: ${esc(params.name || params.email)}</h2>
              ${emailRows([
                ["Name", esc(params.name)],
                ["Email", esc(params.email)],
                ["Role", esc(params.occupation)],
                ["Primary Goal", esc(params.primaryGoal)],
                ["Commitment", esc(params.commitment)],
                ["Wearable", esc(params.wearable)],
              ])}
              ${params.utmLine ? `<p style="color:${MUTE}; font-size:13px; margin:14px 0 0 0; font-family:${BODY_FONT};">Source: ${esc(params.utmLine)}</p>` : ""}
              ${emailNote("Goals", esc(params.goalsDetail))}
              ${emailNote("Injuries", esc(params.injuries))}
              <details style="margin:18px 0 0 0;">
                <summary style="color:${MUTE}; font-size:13px; cursor:pointer; font-family:${BODY_FONT};">Full answers (click to expand)</summary>
                <p style="color:${BODY}; font-size:13px; line-height:1.6; margin:8px 0 0 0; white-space:pre-wrap; font-family:${BODY_FONT};">${esc(params.scoreSummary.slice(0, 2000))}</p>
              </details>`,
    });

    const { data, error } = await sendLogged(resend, "owner_assessment", {
      from: "Marin Lazic <results@marinlazic.com>",
      to: ["Marin@marinlazic.coach"],
      replyTo: params.email,
      subject: `\u{1F525} New Assessment: ${params.name || params.email}`,
      html,
    });

    if (error) {
      console.error("[Email] Assessment notification error:", error);
      return false;
    }

    console.log("[Email] Assessment notification sent, id:", data?.id, "reply-to:", params.email);
    return true;
  } catch (err) {
    console.error("[Email] Failed to send assessment notification:", err);
    return false;
  }
}

// ─── Send Applicant Confirmation Email ──────────────────
export async function sendApplicantConfirmationEmail(params: {
  applicantName: string;
  applicantEmail: string;
}): Promise<boolean> {
  if (!ENV.resendApiKey) {
    console.warn("[Email] RESEND_API_KEY not configured, skipping applicant confirmation");
    return false;
  }

  try {
    const resend = getResendClient();
    const firstName = params.applicantName.split(" ")[0] || "there";

    const html = emailShell({
      title: "Got your application",
      label: "Coaching application",
      content: `${greeting(firstName)}
              <p style="${P_STYLE}">I have your application. I read every one personally and will reply within 24 hours. Nothing else to do for now.</p>
              <p style="${P_STYLE} margin:24px 0 0 0;">Marin</p>`,
    });

    const { data, error } = await sendLogged(resend, "application_confirmation", {
      from: "Marin Lazic <results@marinlazic.com>",
      to: [params.applicantEmail],
      replyTo: "marin@marinlazic.coach",
      subject: "Got your application",
      html,
    });

    if (error) {
      console.error("[Email] Applicant confirmation error:", error);
      return false;
    }

    console.log("[Email] Applicant confirmation sent to", params.applicantEmail, "id:", data?.id);
    return true;
  } catch (err) {
    console.error("[Email] Failed to send applicant confirmation:", err);
    return false;
  }
}

// ─── Shared plain email layout ──────────────────────────
function plainEmailHtml(firstName: string, paragraphs: string[], cta?: { label: string; href: string }, look?: EmailLook): string {
  const body = paragraphs.map(p => `<p style="${P_STYLE}">${p}</p>`).join("");
  const button = cta ? `<p style="margin:26px 0 0 0;">${emailButton(cta.label, cta.href)}</p>` : "";
  const hero = look
    ? `<img src="${EMAIL_IMAGES}/${look.image}.jpg" width="584" alt="${esc(look.alt)}" style="display:block; width:100%; height:auto; border-radius:14px; margin:0 0 26px 0;">`
    : "";
  const signOff = look
    ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:30px 0 0 0;"><tr>
        <td width="64" valign="top"><img src="${EMAIL_IMAGES}/marin-about.jpg" width="56" height="70" alt="Marin Lazic" style="display:block; width:56px; height:70px; border-radius:8px;"></td>
        <td valign="top" style="padding-left:14px; font-family:${BODY_FONT};"><p style="margin:0; color:${INK}; font-size:16px; font-weight:600;">Marin</p><p style="margin:2px 0 0 0; color:${MUTE}; font-size:13px; line-height:1.4;">S&amp;C lead, Australian men's water polo. Paris 2024.</p></td>
      </tr></table>`
    : `<p style="${P_STYLE} margin:26px 0 0 0;">Marin</p>`;
  return emailShell({
    title: "Marin Lazic",
    content: `${hero}${greeting(firstName)}
        ${body}${button}
        ${signOff}`,
  });
}

/** The site's own line drawings, as JPGs, for emails (client/public/images/email). */
const EMAIL_IMAGES = "https://www.marinlazic.com/images/email";
type EmailLook = { image: "pricing-gold" | "coaching-week-wide" | "home-hero-wide" | "pricing-app"; alt: string };

const RESULTS_SENDER = "Marin Lazic <results@marinlazic.com>";
const OWNER_REPLY_TO = "marin@marinlazic.coach";

function firstNameOf(name?: string | null) {
  return (name || "").trim().split(" ")[0] || "there";
}

// ─── Purchase confirmation to the buyer ─────────────────
export async function sendPurchaseConfirmationEmail(params: {
  email: string;
  name?: string | null;
  productName: string;
  amountFormatted: string;
}): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, "purchase_confirmation", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject: `Your ${params.productName} is confirmed`,
      html: plainEmailHtml(firstNameOf(params.name), [
        `Thanks. Your payment of ${params.amountFormatted} for the ${params.productName} has gone through.`,
        "I will be in touch within one business day with your programme and how we start. If you have a question before then, reply to this email.",
      ]),
    });
    if (error) {
      console.error("[Email] Purchase confirmation failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Purchase confirmation failed:", err);
    return false;
  }
}

// ─── Paper subscription: welcome and sign in link ───────
export async function sendMemberWelcomeEmail(params: {
  email: string;
  name?: string | null;
  planName: string;
  amountFormatted: string;
  loginUrl: string;
  /** Set when Basic came from a gift voucher: the date the gift runs to. */
  giftUntil?: string;
}): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, "member_welcome", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject: "You are in",
      html: plainEmailHtml(
        firstNameOf(params.name),
        [
          params.giftUntil
            ? `Your gift is activated. ${params.planName} is yours, free, until ${params.giftUntil}.`
            : `Thanks. Your ${params.planName} subscription has started at ${params.amountFormatted}.`,
          "The button below opens your member page. Answer six quick questions there and your 4 week program is built on the spot, as a PDF.",
          "The button signs you in on this device. To sign in on another one, go to marinlazic.com/members and enter this email address.",
          params.giftUntil
            ? `Nothing is charged and no card is on file. On ${params.giftUntil} it ends by itself. If you want to keep going after that, add a card on your member page.`
            : "Not for you? You have a 14 day money-back guarantee. On your member page, press Refund me. To stop later payments, press Cancel subscription on the same page. You keep your program until the end of the time you paid for.",
        ],
        { label: "Open my member page", href: params.loginUrl },
      ),
    });
    if (error) {
      console.error("[Email] Member welcome failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Member welcome failed:", err);
    return false;
  }
}

// ─── 1:1 online coaching ────────────────────────────────

export async function sendCoachingWelcomeEmail(params: { email: string; name?: string | null; amountFormatted: string; formUrl: string; giftUntil?: string }): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, "coaching_welcome", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject: "Welcome. Your first step",
      html: plainEmailHtml(
        firstNameOf(params.name),
        [
          params.giftUntil
            ? `Your gift is activated. Your 1:1 online coaching is paid for until ${params.giftUntil}. Nothing is charged to you.`
            : `Thanks. Your 1:1 online coaching has started at ${params.amountFormatted}.`,
          "Your first step is the start questions. About 8 minutes, less if you have done my assessment, because those answers carry over. I build your program from your answers, so the more detail, the better it fits.",
          "Then: your invite to the Bridge Athletic app within 2 days, and your first 2 weeks in the app within 5 days. I message you on WhatsApp once I have your answers. From then on, message me any time and I change your next week from it.",
          "If anything is unclear, reply to this email.",
        ],
        { label: "Answer the start questions", href: params.formUrl },
        { image: "pricing-gold", alt: "A drawing of a medal on a dark panel" },
      ),
    });
    if (error) {
      console.error("[Email] Coaching welcome failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Coaching welcome failed:", err);
    return false;
  }
}

export async function sendCoachingIntakeReceivedEmail(params: { email: string; name?: string | null; appEmail: string }): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, "coaching_intake_received", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject: "Got your answers",
      html: plainEmailHtml(firstNameOf(params.name), [
        "Thanks. I have your answers and I am building your first 2 weeks now.",
        `Your Bridge Athletic app invite goes to ${params.appEmail} within 2 days. Download the app and accept it. Your sessions show up there with sets, reps, loads and video.`,
        "I will message you on WhatsApp in the next day or two, so you have my number.",
        "Week 1 includes a few simple tests, so we have your starting numbers to compare against at week 12.",
        "If something changes before then, an injury or a new date, reply to this email.",
      ], undefined, { image: "coaching-week-wide", alt: "A drawing of a training week planned around work, sleep and travel" }),
    });
    if (error) {
      console.error("[Email] Coaching intake receipt failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Coaching intake receipt failed:", err);
    return false;
  }
}

// ─── Programs in the app (shared/appPlan.ts) ────────────
// These three use the approved newsletter look (project email-style): ivory
// page, wordmark with an orange full stop, a site drawing, a line label, a big
// headline, the 5 steps in an oat card with the next one in orange, and the
// portrait sign off. Images are the site's drawings as JPGs, because email
// apps block SVG.

const EMAIL_IMG = "https://www.marinlazic.com/images/email";
const APP_HEAD_FONT = "'DM Sans',Helvetica,Arial,sans-serif";

function appEmailHtml(o: {
  firstName: string;
  image: { src: string; alt: string };
  label: string;
  headline: string;
  paragraphs: string[];
  cta?: { label: string; href: string };
  /** Steps done so far; the next one shows in orange. */
  stepsDone: number;
  download?: boolean;
}): string {
  const label = (t: string) =>
    `<p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;border-top:1px solid #141413;border-bottom:1px solid #141413;padding:6px 0;">${t}</p>`;
  const paras = o.paragraphs.map(t => `<p style="margin:14px 0 0 0;">${t}</p>`).join("");
  const button = o.cta
    ? `<tr><td style="padding:24px 0 0 0;"><a href="${esc(o.cta.href)}" style="display:inline-block;background:#141413;color:#FAF9F5;text-decoration:none;font-weight:600;font-size:15px;padding:14px 24px;border-radius:10px;">${esc(o.cta.label)}</a></td></tr>`
    : "";
  const download = o.download
    ? `<tr><td style="padding:30px 0 0 0;">${label("Get the app")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;"><tr>
<td width="42%" valign="top"><img src="${EMAIL_IMG}/pricing-app.jpg" width="240" alt="A drawing of a phone with a training checklist" style="display:block;width:100%;height:auto;border-radius:14px;"></td>
<td width="58%" valign="top" style="padding-left:22px;font-size:15px;line-height:1.55;">
<p style="margin:0;font-family:${APP_HEAD_FONT};font-weight:700;font-size:20px;line-height:1.15;">BridgeAthletic</p>
<p style="margin:8px 0 0 0;">Free. It may show as BridgeTracker. Sign in with the email your invite goes to.</p>
<p style="margin:14px 0 0 0;"><a href="${BRIDGE_IOS_URL}" style="display:inline-block;background:#141413;color:#FAF9F5;text-decoration:none;font-weight:600;font-size:14px;padding:10px 16px;border-radius:10px;margin:0 6px 6px 0;">iPhone</a><a href="${BRIDGE_ANDROID_URL}" style="display:inline-block;background:#F0EEE6;color:#141413;text-decoration:none;font-weight:600;font-size:14px;padding:10px 16px;border-radius:10px;margin:0 0 6px 0;">Android</a></p>
</td></tr></table></td></tr>`
    : "";
  const steps = APP_STEPS.map((st, i) => {
    const colour = i < o.stepsDone ? "#B8B5AA" : i === o.stepsDone ? "#FF5A36" : "#141413";
    const text = i < o.stepsDone ? "color:#8A887F;" : "";
    const last = i === APP_STEPS.length - 1;
    return `<tr><td width="28" valign="top" style="padding-top:5px;"><div style="width:10px;height:10px;border-radius:5px;background:${colour};"></div></td><td style="padding:0 0 ${last ? 0 : 14}px 0;font-size:15px;line-height:1.5;${text}"><b>${i + 1}. ${st.title}.</b> ${st.what}${i < o.stepsDone ? " Done." : ""}</td></tr>`;
  }).join("");
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Marin Lazic</title></head>
<body style="margin:0;padding:0;background:#FAF9F5;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF9F5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;font-family:Inter,Helvetica,Arial,sans-serif;color:#141413;">
<tr><td style="padding:0 0 18px 0;font-family:${APP_HEAD_FONT};font-weight:700;font-size:18px;letter-spacing:-0.01em;">Marin Lazic<span style="color:#FF5A36;">.</span></td></tr>
<tr><td><img src="${o.image.src}" width="600" alt="${esc(o.image.alt)}" style="display:block;width:100%;height:auto;border-radius:14px;"></td></tr>
<tr><td style="padding:30px 0 0 0;">${label(o.label)}
<h1 style="margin:18px 0 0 0;font-family:${APP_HEAD_FONT};font-weight:700;font-size:34px;line-height:1.08;letter-spacing:-0.02em;">${o.headline}</h1></td></tr>
<tr><td style="padding:4px 0 0 0;font-size:16px;line-height:1.6;"><p style="margin:14px 0 0 0;">Hi ${esc(o.firstName)},</p>${paras}</td></tr>
${button}
${download}
<tr><td style="padding:34px 0 0 0;">${label("Your 5 steps")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;background:#F0EEE6;border-radius:14px;"><tr><td style="padding:20px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${steps}</table></td></tr></table></td></tr>
<tr><td style="padding:34px 0 0 0;border-top:1px solid #DDDBD0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;"><tr>
<td width="76" valign="top"><img src="${EMAIL_IMG}/marin-about.jpg" width="64" alt="A drawing of Marin Lazic" style="display:block;width:64px;height:auto;border-radius:10px;"></td>
<td valign="top" style="font-size:15px;line-height:1.55;"><p style="margin:0;">Questions? Reply to this email. I read every one.</p><p style="margin:8px 0 0 0;font-family:${APP_HEAD_FONT};font-weight:700;">Marin</p><p style="margin:2px 0 0 0;font-size:13px;color:#5f5d56;">S&amp;C lead, Australian men's water polo. Paris 2024.</p></td>
</tr></table></td></tr>
</table></td></tr></table></body></html>`;
}

async function sendAppEmail(kind: "app_welcome" | "app_intake_received" | "app_ready", email: string, subject: string, html: string): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, kind, {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [email],
      replyTo: OWNER_REPLY_TO,
      subject,
      html,
    });
    if (error) {
      console.error(`[Email] ${kind} failed:`, error);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[Email] ${kind} failed:`, err);
    return false;
  }
}

export function appWelcomeHtml(params: { name?: string | null; amountFormatted: string; formUrl: string; giftUntil?: string }): string {
  return appEmailHtml({
    firstName: firstNameOf(params.name),
    image: { src: `${EMAIL_IMG}/coaching-week-wide.jpg`, alt: "A drawing of a training week" },
    label: "Programs in the app",
    headline: "You're in.<br>Now tell me about you.",
    paragraphs: [
      params.giftUntil
        ? `Your gift is activated. Programs in the app is paid for until ${esc(params.giftUntil)}.`
        : `Thanks. Your plan has started at ${esc(params.amountFormatted)}.`,
      "Next, answer a few short questions and add your WhatsApp number. It takes about 2 minutes. Did my assessment already? I've filled in what you told me, so it's quicker.",
      `Then I message you on WhatsApp ${APP_SETUP_TIME} to say hello. You tell me what you want and I pick the right program with you.`,
    ],
    cta: { label: "Answer the questions", href: params.formUrl },
    stepsDone: 1,
    download: true,
  });
}

export function appIntakeReceivedHtml(params: { name?: string | null; appEmail: string; programName: string }): string {
  return appEmailHtml({
    firstName: firstNameOf(params.name),
    image: { src: `${EMAIL_IMG}/home-hero-wide.jpg`, alt: "Line drawings of a squat rack, a moon over a sleep graph and a recovery curve" },
    label: "Got it",
    headline: "Got it.<br>Talk soon on WhatsApp.",
    paragraphs: [
      `I'll message you on WhatsApp ${APP_SETUP_TIME} to say hello. Tell me what you want from the next few months and I'll pick the right program with you.`,
      `Then I add you to my Bridge team and the invite goes to ${esc(params.appEmail)}. Open it, set a password, then sign in to the app with that same email. Downloading the app on its own won't show your program, so wait for the invite.`,
      "If something changes, an injury or a new goal, reply to this email.",
    ],
    stepsDone: 2,
    download: true,
  });
}

export function appReadyHtml(params: { name?: string | null; appEmail: string; programName: string }): string {
  return appEmailHtml({
    firstName: firstNameOf(params.name),
    image: { src: `${EMAIL_IMG}/pricing-app.jpg`, alt: "A drawing of a phone with a training checklist" },
    label: "You're set up",
    headline: "Your program is<br>on your phone.",
    paragraphs: [
      `Your Bridge invite has gone to ${esc(params.appEmail)}, and ${esc(params.programName)} is on your account.`,
      "<b>1.</b> Open the invite email from Bridge and set a password. Check spam if it isn't in your inbox.<br><b>2.</b> Open the app and sign in with that same email.<br><b>3.</b> Your first session is on today's date. Tap it, watch the video for each exercise, and log what you lift.",
      "Downloading the app on its own won't show your program. Accept the invite first.",
      "Log every session. That's how you see the numbers go up.",
    ],
    stepsDone: 4,
    download: true,
  });
}

/** Right after payment: answer the questions, then a WhatsApp hello. */
export function sendAppWelcomeEmail(params: { email: string; name?: string | null; amountFormatted: string; formUrl: string; giftUntil?: string }): Promise<boolean> {
  return sendAppEmail("app_welcome", params.email, "You're in. Tell me about you", appWelcomeHtml(params));
}

/** After the questions: what they picked and what to do while they wait. */
export function sendAppIntakeReceivedEmail(params: { email: string; name?: string | null; appEmail: string; programName: string }): Promise<boolean> {
  return sendAppEmail("app_intake_received", params.email, "Got it. I'll message you on WhatsApp", appIntakeReceivedHtml(params));
}

/** Marin pressed "invite sent": you're set up. */
export function sendAppReadyEmail(params: { email: string; name?: string | null; appEmail: string; programName: string }): Promise<boolean> {
  return sendAppEmail("app_ready", params.email, "You're set up in the app", appReadyHtml(params));
}

export async function sendMemberLoginEmail(params: { email: string; name?: string | null; loginUrl: string }): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, "member_login", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject: "Your sign in link",
      html: plainEmailHtml(
        firstNameOf(params.name),
        ["Here is your sign in link for your member page. It works for 30 minutes.", "If you did not ask for it, ignore this email."],
        { label: "Sign in", href: params.loginUrl },
      ),
    });
    if (error) {
      console.error("[Email] Member login link failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Member login link failed:", err);
    return false;
  }
}

// ─── Basic: program ready and week 4 check in ───────────
export async function sendMemberProgramEmail(params: { email: string; name?: string | null; block: number; goalLabel: string; loginUrl: string }): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const first = params.block === 1;
    const { error } = await sendLogged(resend, "member_program", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject: first ? "Your program is ready" : `Your next program is ready (block ${params.block})`,
      html: plainEmailHtml(
        firstNameOf(params.name),
        [
          first
            ? `Your 4 week program is built. Goal: ${params.goalLabel.toLowerCase()}.`
            : `Block ${params.block} is built. New exercises, same goal: ${params.goalLabel.toLowerCase()}.`,
          "Open your member page and download the PDF. Print it or keep it on your phone, and write every load in the boxes.",
          "Week 1 sets your numbers. Week 4 tests them again. Questions? Reply to this email.",
          "To cancel, open your member page and press Cancel subscription. You can do it any time.",
        ],
        { label: "Get my program", href: params.loginUrl },
      ),
    });
    if (error) {
      console.error("[Email] Member program failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Member program failed:", err);
    return false;
  }
}

export async function sendMemberCheckinEmail(params: { email: string; name?: string | null; block: number; loginUrl: string }): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, "member_checkin", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject: "Week 4. How did it go?",
      html: plainEmailHtml(
        firstNameOf(params.name),
        [
          `You are in the last week of block ${params.block}. Do the week 4 tests and compare them with week 1.`,
          "Reply to this email with: how many sessions you did, your week 1 and week 4 numbers, and anything that was sore.",
          "Want a different goal, more or fewer days, or different equipment for the next block? Change your answers on your member page before it is built. Your next program arrives in a few days.",
        ],
        { label: "Open my member page", href: params.loginUrl },
      ),
    });
    if (error) {
      console.error("[Email] Member check in failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Member check in failed:", err);
    return false;
  }
}

export type MemberLiftLine = { name: string; week1: number | null; best: number | null; change: number | null };

function liftRowsHtml(lifts: MemberLiftLine[]): string {
  const rows = lifts
    .filter(l => l.week1 != null)
    .map(l => {
      const change = l.change == null ? "" : l.change > 0 ? `<span style="color:#1a7f37;">+${l.change} kg</span>` : l.change < 0 ? `${l.change} kg` : "same";
      return `<tr><td style="padding:6px 12px 6px 0;border-bottom:1px solid #eee;">${l.name}</td><td style="padding:6px 12px;border-bottom:1px solid #eee;white-space:nowrap;">${l.week1} kg</td><td style="padding:6px 12px;border-bottom:1px solid #eee;white-space:nowrap;">${l.best != null ? `${l.best} kg` : "-"}</td><td style="padding:6px 0 6px 12px;border-bottom:1px solid #eee;white-space:nowrap;">${change}</td></tr>`;
    })
    .join("");
  if (!rows) return "";
  return `<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px;line-height:1.4;margin:4px 0 0 0;"><tr style="color:#888;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;white-space:nowrap;"><td style="padding:0 12px 6px 0;">Lift</td><td style="padding:0 12px 6px;">Week 1</td><td style="padding:0 12px 6px;">Best since</td><td style="padding:0 0 6px 12px;">Change</td></tr>${rows}</table>`;
}

/** Weekly progress: sent after weeks 1, 2 and 3 of a block. */
type MemberWeeklyParams = {
  email: string;
  name?: string | null;
  block: number;
  week: number;
  done: number;
  perWeek: number;
  lifts: MemberLiftLine[];
  nextFocus: string;
  loginUrl: string;
};

/** The weekly email's subject and HTML. Exported for previews and tests. */
export function memberWeeklyEmail(params: MemberWeeklyParams): { subject: string; html: string } {
  const { week, done, perWeek } = params;
  const paragraphs: string[] = [];
  if (done === 0) {
    paragraphs.push(`No sessions logged in week ${week}. That happens. Start this week with day 1 and keep it simple.`);
    paragraphs.push("If something got in the way, an injury, travel, a busy week, reply and tell me. I read every reply.");
  } else {
    paragraphs.push(`Week ${week} of block ${params.block}: you did ${done} of ${perWeek} sessions.${done >= perWeek ? " Every session. Good work." : ""}`);
    const table = liftRowsHtml(params.lifts);
    if (table) paragraphs.push(`Your main lifts, as estimated 1RM:${table}`);
  }
  paragraphs.push(params.nextFocus);
  return {
    subject: done === 0 ? `Week ${week}: nothing logged yet` : `Week ${week} done: ${done} of ${perWeek} sessions`,
    html: plainEmailHtml(firstNameOf(params.name), paragraphs, { label: `Log week ${week + 1}`, href: params.loginUrl }),
  };
}

export async function sendMemberWeeklyEmail(params: MemberWeeklyParams): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  const { subject, html } = memberWeeklyEmail(params);
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, "member_weekly", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject,
      html,
    });
    if (error) {
      console.error("[Email] Member weekly failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Member weekly failed:", err);
    return false;
  }
}

/** End of block report: sent on day 28, just before the next program. */
type MemberReportParams = {
  email: string;
  name?: string | null;
  block: number;
  done: number;
  total: number;
  lifts: MemberLiftLine[];
  feel: { sleep: number | null; energy: number | null; soreness: number | null };
  loginUrl: string;
};

/** The end of block report's subject and HTML. Exported for previews and tests. */
export function memberReportEmail(params: MemberReportParams): { subject: string; html: string } {
  const pct = params.total ? Math.round((params.done / params.total) * 100) : 0;
  const up = params.lifts.filter(l => (l.change ?? 0) > 0);
  const paragraphs: string[] = [
    `Block ${params.block} is done. You trained ${params.done} of ${params.total} sessions (${pct}%).`,
  ];
  const table = liftRowsHtml(params.lifts);
  if (table) paragraphs.push(`Your main lifts, as estimated 1RM:${table}`);
  const tested = params.lifts.filter(l => l.change != null);
  if (up.length && up.length === tested.length) paragraphs.push(`Every main lift went up. That is the point of the block.`);
  else if (up.length) paragraphs.push(`${up.length} of ${tested.length} main lifts went up. That is the point of the block.`);
  if (params.feel.sleep != null || params.feel.energy != null) {
    paragraphs.push(`How you felt in your last sessions, out of 5: sleep ${params.feel.sleep ?? "-"}, energy ${params.feel.energy ?? "-"}, soreness ${params.feel.soreness ?? "-"}.`);
  }
  paragraphs.push(
    params.done
      ? "Your next program arrives in a separate email today. Its kg targets come from the numbers above, so it starts where you finished."
      : "Your next program arrives in a separate email today. Log your sessions on the member page and the next one sets its kg from what you lift.",
  );
  return {
    subject: `Your block ${params.block} report`,
    html: plainEmailHtml(firstNameOf(params.name), paragraphs, { label: "Open my member page", href: params.loginUrl }),
  };
}

export async function sendMemberBlockReportEmail(params: MemberReportParams): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  const { subject, html } = memberReportEmail(params);
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, "member_report", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject,
      html,
    });
    if (error) {
      console.error("[Email] Member report failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Member report failed:", err);
    return false;
  }
}

// ─── Abandoned assessment reminder ──────────────────────
export async function sendAssessmentReminderEmail(params: {
  email: string;
  name?: string | null;
  resumeUrl: string;
}): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, "assessment_reminder", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject: "Your performance assessment is waiting",
      html: plainEmailHtml(
        firstNameOf(params.name),
        [
          "You started the performance assessment and did not get to the end. Your answers are saved, so you can pick it up where you left off.",
          "It takes about five minutes to finish and you get a written report on your sleep, stress, training, nutrition and recovery.",
          "If now is not the time, no problem. The link stays open.",
        ],
        { label: "Finish your assessment", href: params.resumeUrl }
      ),
    });
    if (error) {
      console.error("[Email] Reminder failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Reminder failed:", err);
    return false;
  }
}

// ─── Enquiry confirmation ───────────────────────────────
/** The Recovery Guide, with the PDF attached and a link in case the attachment is stripped. */
export async function sendRecoveryGuideEmail(params: { email: string; firstName?: string | null }): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { readFile } = await import("node:fs/promises");
    const { publicFilePath } = await import("./_core/vite");
    const pdfPath = publicFilePath(RECOVERY_GUIDE.pdfPath.replace(/^\//, ""));
    let attachments: Array<{ filename: string; content: Buffer; contentType: string }> | undefined;
    try {
      attachments = [{ filename: "The Recovery Guide.pdf", content: await readFile(pdfPath), contentType: "application/pdf" }];
    } catch (err) {
      console.warn("[Email] Recovery Guide PDF not found, sending the link only:", err);
    }
    const link = `${ENV.siteOrigin}${RECOVERY_GUIDE.pdfPath}`;
    const { error } = await sendLogged(resend, "guide_delivery", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject: "Your Recovery Guide",
      html: plainEmailHtml(
        firstNameOf(params.firstName),
        [
          "Here is the Recovery Guide. It is attached, and it is also at the link below if the attachment does not come through.",
          "The short version: a heavy lifting day, a long run and a week of back to back meetings each leave a different kind of fatigue, and each needs a different fix. The guide shows you how to tell them apart and what to do about each one, with the numbers.",
          "Start with the thirty second morning check in section 09, and keep section 07 for the days something goes sideways. Do it for two weeks and you will see your pattern.",
          "If you want to know where you stand across sleep, stress, training and recovery, the free assessment takes about five minutes. Reply to this email if you have a question. I read every one.",
        ],
        { label: "Open the guide", href: link }
      ),
      attachments,
    });
    if (error) {
      console.error("[Email] Recovery Guide delivery failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Recovery Guide delivery failed:", err);
    return false;
  }
}

export async function sendEnquiryConfirmationEmail(params: {
  email: string;
  name?: string | null;
  corporate?: boolean;
  speaking?: boolean;
  /** Set for waitlist sign ups: what they are waiting for, e.g. "programs on paper". */
  waitlistOffer?: string;
}): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, "enquiry_confirmation", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [params.email],
      replyTo: OWNER_REPLY_TO,
      subject: params.waitlistOffer ? "You are on the list" : "Got your message",
      html: plainEmailHtml(firstNameOf(params.name), params.waitlistOffer ? [
        `You are on the list for ${params.waitlistOffer}. I will email you the link the day it opens. There is nothing to pay until then.`,
        "If you have a question before then, reply to this email.",
      ] : [
        params.speaking
          ? "Thanks for the speaking enquiry. I have your note and will reply by email within one business day."
          : params.corporate
          ? "Thanks for the enquiry about corporate health and performance. I have your note and will reply by email within one business day."
          : "Thanks for your message. I have it and will reply by email within one business day.",
        "If it is quicker, reply to this email with any detail you want to add.",
      ]),
    });
    if (error) {
      console.error("[Email] Enquiry confirmation failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Enquiry confirmation failed:", err);
    return false;
  }
}

// ─── Program check report ───────────────────────────────
const ART = `${EMAIL_IMAGES}/program-check`;
const NOTE = `color:${MUTE}; font-size:13px; line-height:1.35; font-family:${BODY_FONT};`;
const BIG = `color:${INK}; font-size:28px; font-weight:700; line-height:1; font-family:${HEAD_FONT};`;
const table = (inner: string, style = "", spacing = 0) =>
  `<table role="presentation" cellspacing="${spacing}" cellpadding="0" border="0" width="100%" style="${style}">${inner}</table>`;

/** One panel per count: ivory when there is enough, a dashed orange line when there is not. */
function artPanels(panels: { img: string; width: number; n: number; ok: boolean; name: string; plain: string }[]): string {
  return table(
    `<tr>${panels
      .map(
        p => `<td align="center" valign="top" width="${Math.floor(100 / panels.length)}%" style="border:2px ${p.ok ? `solid ${PAPER}` : "dashed #FF5A36"}; border-radius:8px; ${p.ok ? `background-color:${PAPER}; ` : ""}padding:14px 2px;">
          <img src="${ART}/${p.img}-${p.ok ? "good" : "low"}.png" width="${p.width}" alt="" style="display:block; width:100%; max-width:${p.width}px; height:auto; margin:0 auto 10px auto;">
          <div style="${BIG}">${p.n}</div>
          <div style="color:${INK}; font-size:13px; font-weight:500; line-height:1.35; margin-top:5px; font-family:${BODY_FONT};">${p.name}</div>
          <div style="${NOTE}">${p.plain}</div>
        </td>`
      )
      .join("")}</tr>`,
    "border-collapse:separate; table-layout:fixed;",
    6
  );
}

/**
 * The drawings from the report page. Email apps do not show SVG, so the figures
 * are PNG files from scripts/program-check-email-art.mjs. Every number is text,
 * so the email still makes sense with pictures turned off.
 */
function programArt(id: CheckId, r: ProgramReport): string {
  const { balance, planes, overload, volume, ground } = r.checks;
  if (id === "balance") {
    const plates = (n: number) => Math.min(8, Math.ceil(n / 2));
    return `<img src="${ART}/balance-${plates(balance.push)}-${plates(balance.pull)}.png" width="400" alt="Push ${balance.push} sets, pull ${balance.pull} sets" style="display:block; width:100%; max-width:400px; height:auto; margin:0 auto;">
      ${table(`<tr><td style="${NOTE}"><span style="${BIG}">${balance.push}</span> push sets</td><td align="right" style="${NOTE}"><span style="${BIG}">${balance.pull}</span> pull sets</td></tr>`, "max-width:400px; margin:0 auto;")}`;
  }
  if (id === "planes")
    return artPanels(PLANES.map(p => ({ img: p, width: 96, n: planes.sets[p], ok: planes.sets[p] >= PLANE_SETS, name: PLANE_LABEL[p].name, plain: PLANE_LABEL[p].plain })));
  if (id === "overload") {
    const up = overload.status === "good";
    return `<img src="${ART}/overload-${up ? "good" : "low"}.png" width="400" alt="${up ? "Four weeks, each one harder" : "Four weeks, all the same"}" style="display:block; width:100%; max-width:400px; height:auto; margin:0 auto;">
      ${table(`<tr>${[1, 2, 3, 4].map(w => `<td align="center" width="25%" style="${NOTE} color:${INK};">Week ${w}</td>`).join("")}</tr>`, "max-width:400px; margin:4px auto 0 auto;")}`;
  }
  if (id === "volume") {
    const rows = volume.rows
      .map(v => {
        const n = Math.min(12, Math.max(v.sets, v.target));
        const bars = Array.from({ length: n }, (_, i) => `<td width="9" height="20" style="width:9px; height:20px; font-size:0; line-height:0; border-radius:3px; ${i < v.sets ? `background-color:#F6DC98; border:1px solid ${INK};` : "border:1px dashed #FF5A36;"}">&nbsp;</td>`).join("");
        return `<tr><td width="96" style="color:${INK}; font-size:13px; font-weight:500; font-family:${BODY_FONT};">${MOVEMENT_LABEL[v.movement]}</td><td><table role="presentation" cellspacing="2" cellpadding="0" border="0" style="border-collapse:separate;"><tr>${bars}</tr></table></td><td width="46" align="right" style="${NOTE} white-space:nowrap;"><b style="color:${INK};">${v.sets}</b>${v.sets < v.target ? ` of ${v.target}` : ""}</td></tr>`;
      })
      .join("");
    const z = volume.zones;
    const total = z.heavy + z.medium + z.light;
    const zones = [
      { k: "Heavy", d: "80% and up", n: z.heavy, c: INK },
      { k: "Medium", d: "65 to 79%", n: z.medium, c: "#8FB3E2" },
      { k: "Light", d: "under 65%", n: z.light, c: "#F6DC98" },
    ].map(x => ({ ...x, pct: total ? Math.round((x.n / total) * 100) : 0 }));
    const zoneBar = total
      ? `<div style="margin-top:16px;">${table(`<tr>${zones.filter(x => x.n).map(x => `<td width="${Math.max(1, x.pct)}%" height="28" style="height:28px; background-color:${x.c}; font-size:0; line-height:0;">&nbsp;</td>`).join("")}</tr>`, `border:2px solid ${INK};`)}
        ${table(`<tr>${zones.map(x => `<td width="33%" valign="top" style="${NOTE} padding-top:8px;"><b style="color:${INK};">${x.k} ${x.pct}%</b><br>${x.d}</td>`).join("")}</tr>`)}</div>`
      : "";
    return table(rows) + zoneBar;
  }
  return ground
    ? artPanels([
        { img: "ground", width: 150, n: ground.getUps, ok: ground.getUps >= GROUND_SETS, name: "Ground to standing", plain: "Floor to feet" },
        { img: "carry", width: 150, n: ground.carries, ok: ground.carries >= GROUND_SETS, name: "Loaded carries", plain: "Walk with weight" },
      ])
    : "";
}

/** The report from /program-check: every result with its drawing, and the link to the full page. */
export function programReportHtml(p: { name?: string | null; report: ProgramReport; reportUrl: string }): string {
  const order = (["balance", "planes", "overload", "volume", "ground"] as CheckId[]).filter(id => p.report.checks[id]);
  const count = checkCount(p.report);
  const tag: Record<string, string> = { good: `background-color:#CCDED5; color:${INK};`, fix: `background-color:${INK}; color:${PAPER};`, missing: `background-color:#FF5A36; color:${INK};` };
  const cards = order
    .map((id, i) => {
      const c = p.report.checks[id]!;
      return `<div style="margin-top:14px;">${emailCard(`${table(`<tr>
          <td style="color:${INK}; font-size:21px; font-weight:700; line-height:1.2; padding-right:10px; font-family:${HEAD_FONT};">${i + 1}. ${esc(CHECK_TITLE[id])}</td>
          <td align="right" valign="top" width="92"><span style="display:inline-block; ${tag[c.status]} border-radius:6px; padding:4px 9px; font-size:13px; font-weight:500; white-space:nowrap; font-family:${BODY_FONT};">${esc(STATUS_LABEL[c.status])}</span></td>
        </tr>`)}
        <div style="margin:18px 0;">${programArt(id, p.report)}</div>
        <p style="color:${BODY}; font-size:15px; line-height:1.55; margin:0; font-family:${BODY_FONT};">${esc(c.finding)}</p>
        <p style="color:${INK}; font-size:15px; line-height:1.55; margin:8px 0 0 0; font-family:${BODY_FONT};"><strong>What to do:</strong> ${esc(c.fix)}</p>`)}</div>`;
    })
    .join("");
  return emailShell({
    title: "Your program report",
    label: "Program report",
    content: `${greeting(firstNameOf(p.name))}
      <p style="${P_STYLE}">Thanks for sending your program. I checked ${count === 5 ? "five" : "four"} things.</p>
      <p style="color:${INK}; font-size:72px; font-weight:700; line-height:1; letter-spacing:-3px; margin:0 0 20px 0; font-family:${HEAD_FONT};">${p.report.passed}<span style="color:${MUTE}; font-size:24px; letter-spacing:-0.4px;"> of ${count} good</span></p>
      ${cards}
      <p style="margin:24px 0;">${emailButton("Open the full report", p.reportUrl)}</p>
      <p style="${P_STYLE}">One question. What do you want this program to do for you? Reply and tell me.</p>
      <p style="${P_STYLE} margin:0;">Cheers,<br>Marin</p>
      <p style="color:${MUTE}; font-size:13px; line-height:1.5; margin:26px 0 0 0; font-family:${BODY_FONT};">This checks what is written in your program. It does not know your technique, your injuries or your health. The report stays online for 90 days.</p>`,
  });
}

export async function sendProgramReportEmail(p: { email: string; name?: string | null; report: ProgramReport; reportUrl: string }): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const { error } = await sendLogged(getResendClient(), "program_report", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [p.email],
      replyTo: OWNER_REPLY_TO,
      subject: `Your program report: ${p.report.passed} of ${checkCount(p.report)} good`,
      html: programReportHtml(p),
    });
    if (error) console.error("[Email] Program report failed:", error);
    return !error;
  } catch (err) {
    console.error("[Email] Program report failed:", err);
    return false;
  }
}

/** The buyer's confirmation after paying for the program rewrite. */
export async function sendRewritePaidEmail(p: { email: string; name?: string | null; amountFormatted: string; reportUrl: string }): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const { error } = await sendLogged(getResendClient(), "program_rewrite_paid", {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [p.email],
      replyTo: OWNER_REPLY_TO,
      subject: "Got it. I'm writing your program",
      html: plainEmailHtml(firstNameOf(p.name), [
        `Thanks. Your payment of ${p.amountFormatted} for the program rewrite has gone through.`,
        "I already have your program and your report. Now I need six short answers about your days, your gym and anything that hurts. It takes about two minutes. If you have already sent them, you are done.",
        "Then I write your new program and email you when it is ready. If there is something else I should know, reply to this email. It comes to me.",
      ], { label: "Answer the questions", href: p.reportUrl }),
    });
    if (error) console.error("[Email] Rewrite confirmation failed:", error);
    return !error;
  } catch (err) {
    console.error("[Email] Rewrite confirmation failed:", err);
    return false;
  }
}

// ─── Gift vouchers (Christmas 2026) ─────────────────────
// Same shell as every other email, with a pine, red and gold stripe on top
// and the label in holly red. See shared/gifts.ts for when each one goes.

const XMAS_PINE = "#1E4A36";
const XMAS_HOLLY = "#C8102E";
const XMAS_GOLD = "#FFC20E";

function giftStripe(): string {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:0 0 26px 0;"><tr><td height="6" style="background-color:${XMAS_PINE}; font-size:0; line-height:0;">&nbsp;</td><td height="6" width="28%" style="background-color:${XMAS_HOLLY}; font-size:0; line-height:0;">&nbsp;</td><td height="6" width="12%" style="background-color:${XMAS_GOLD}; font-size:0; line-height:0;">&nbsp;</td></tr></table>`;
}

function giftHeading(text: string): string {
  return `<p style="color:${INK}; font-size:28px; font-weight:700; line-height:1.15; letter-spacing:-0.5px; margin:0 0 18px 0; font-family:${HEAD_FONT};">${text}</p>`;
}

function giftQuote(message: string, from?: string | null): string {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:0 0 18px 0;"><tr><td style="border-left:3px solid ${XMAS_HOLLY}; padding:4px 0 4px 14px; color:${INK}; font-size:16px; line-height:1.55; font-family:${BODY_FONT};">${esc(message)}${from ? `<br><span style="color:${MUTE}; font-size:14px;">From ${esc(from)}</span>` : ""}</td></tr></table>`;
}

function giftSteps(code: string): string {
  const steps = [
    `Open <a href="https://marinlazic.com/redeem" style="color:${INK};">marinlazic.com/redeem</a>, or scan the code on your voucher.`,
    `Enter the code <b style="color:${XMAS_HOLLY}; letter-spacing:0.5px;">${esc(code)}</b> and your email.`,
    "Start training. Basic: answer six questions and your first program is built. Coaching: answer the start questions. Program: I email your Bridge link.",
  ];
  return emailCard(
    steps
      .map(
        (t, i) =>
          `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%"><tr><td width="34" valign="top" style="color:${XMAS_HOLLY}; font-size:22px; font-weight:700; font-family:${HEAD_FONT}; padding:${i ? "12px" : "0"} 0 0 0;">${i + 1}</td><td style="color:${BODY}; font-size:15px; line-height:1.55; font-family:${BODY_FONT}; padding:${i ? "14px" : "2px"} 0 0 0;">${t}</td></tr></table>`,
      )
      .join(""),
  );
}

type GiftEmailBase = {
  code: string;
  giftTitle: string;
  recipientName: string;
  buyerName?: string | null;
  message?: string | null;
  validUntil: string;
};

async function sendGift(kind: EmailKind, to: string, subject: string, label: string, content: string, attachments?: Array<{ filename: string; content: Buffer; contentType: string }>): Promise<boolean> {
  if (!ENV.resendApiKey) return false;
  try {
    const resend = getResendClient();
    const { error } = await sendLogged(resend, kind, {
      from: ENV.resendFromEmail || RESULTS_SENDER,
      to: [to],
      replyTo: OWNER_REPLY_TO,
      subject,
      html: emailShell({ title: subject, label: `<span style="color:${XMAS_HOLLY};">${label}</span>`, content: `${giftStripe()}${content}<p style="${P_STYLE} margin:26px 0 0 0;">Marin</p>` }),
      ...(attachments ? { attachments } : {}),
    });
    if (error) {
      console.error(`[Email] ${kind} failed:`, error);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[Email] ${kind} failed:`, err);
    return false;
  }
}

const firstOf = (name: string) => name.trim().split(/\s+/)[0] || "them";

/** To the buyer, straight after payment, with the voucher PDF. */
export async function sendGiftThankYouEmail(p: GiftEmailBase & { buyerEmail: string; amountFormatted: string; welcomeDate: string; christmasCopy: boolean; pdf?: Buffer | null; voucherUrl: string }): Promise<boolean> {
  const them = esc(firstOf(p.recipientName));
  const content = `${giftHeading(`Thank you${p.buyerName ? `, ${esc(firstNameOf(p.buyerName))}` : ""}.`)}
<p style="${P_STYLE}">${them}'s voucher is ${p.pdf ? "attached" : "ready"}. Print it, fold it, put it under the tree. Page two has the steps to activate it.</p>
${p.pdf ? "" : `<p style="margin:0 0 18px 0;">${emailButton("Download the voucher", p.voucherUrl)}</p>`}
${emailNote("What happens next", `${p.christmasCopy ? `25 December: ${them} also gets the voucher by email in the morning.<br>` : "25 December: you give " + them + " the voucher.<br>"}${esc(p.welcomeDate)}: I email ${them} to say hello and help them activate it.<br>From there, I look after them.`)}
<div style="margin:16px 0 0 0;">${emailRows([
    ["Gift", esc(p.giftTitle)],
    ["For", esc(p.recipientName)],
    ["Code", `<b style="color:${XMAS_HOLLY}; letter-spacing:0.5px;">${esc(p.code)}</b>`],
    ["Valid until", esc(p.validUntil)],
    ["Paid", esc(p.amountFormatted)],
  ])}</div>
<p style="${P_STYLE} margin-top:22px;">If their email is wrong, or you would like me to wait until another day, reply to this email. It comes to me.</p>
${p.pdf ? `<p style="margin:0;">${emailButton("Download the voucher again", p.voucherUrl)}</p>` : ""}`;
  return sendGift("gift_thank_you", p.buyerEmail, `Thank you. ${firstOf(p.recipientName)}'s gift is ready.`, "Christmas 2026", content, p.pdf ? [{ filename: `Gift voucher for ${firstOf(p.recipientName)}.pdf`, content: p.pdf, contentType: "application/pdf" }] : undefined);
}

/** To the person, on Christmas morning, only when the buyer ticked the box. */
export async function sendGiftChristmasEmail(p: GiftEmailBase & { recipientEmail: string; pdf?: Buffer | null; redeemUrl: string }): Promise<boolean> {
  const from = p.buyerName ? esc(firstNameOf(p.buyerName)) : "Someone";
  const content = `${giftHeading(`Merry Christmas, ${esc(firstOf(p.recipientName))}.`)}
<p style="${P_STYLE}">${from} got you something: <b style="color:${INK};">${esc(p.giftTitle)}</b> with me.</p>
${p.message ? giftQuote(p.message, p.buyerName) : ""}
<p style="${P_STYLE}">No rush. It is good until ${esc(p.validUntil)}. I will email you on 27 December with how to start. Or start now:</p>
<p style="margin:0 0 6px 0;">${emailButton("Activate my gift", p.redeemUrl)}</p>`;
  return sendGift("gift_christmas", p.recipientEmail, `${p.buyerName ? firstNameOf(p.buyerName) : "Someone"} got you something`, "Merry Christmas", content, p.pdf ? [{ filename: "Your gift voucher.pdf", content: p.pdf, contentType: "application/pdf" }] : undefined);
}

/** To the person, on 27 December (or the day after purchase): hello and the three steps. */
export async function sendGiftWelcomeEmail(p: GiftEmailBase & { recipientEmail: string; redeemUrl: string }): Promise<boolean> {
  const from = p.buyerName ? esc(firstNameOf(p.buyerName)) : "Someone";
  const content = `${giftHeading(`Hi ${esc(firstOf(p.recipientName))}, I'm Marin.`)}
<p style="${P_STYLE}">${from} gave you <b style="color:${INK};">${esc(p.giftTitle)}</b> with me. I hope Christmas was good. Here is how to start when you are ready.</p>
${giftSteps(p.code)}
<p style="margin:24px 0 18px 0;">${emailButton("Activate my gift", p.redeemUrl)}</p>
<p style="${P_STYLE}">No rush. It is good until ${esc(p.validUntil)}. Lost the voucher? This email is all you need.</p>`;
  return sendGift("gift_welcome", p.recipientEmail, `${p.buyerName ? `${firstNameOf(p.buyerName)}'s` : "Your"} gift. Here is how to start.`, "Your gift", content);
}

/** To the person, once, if they have not activated. */
export async function sendGiftReminderEmail(p: GiftEmailBase & { recipientEmail: string; redeemUrl: string }): Promise<boolean> {
  const from = p.buyerName ? esc(firstNameOf(p.buyerName)) : "Someone";
  const content = `${giftHeading("Ready when you are.")}
<p style="${P_STYLE}">${from} gave you ${esc(p.giftTitle)}. Your code <b style="color:${XMAS_HOLLY};">${esc(p.code)}</b> is still good, until ${esc(p.validUntil)}. It takes two minutes to start.</p>
<p style="margin:0 0 18px 0;">${emailButton("Activate my gift", p.redeemUrl)}</p>
<p style="color:${MUTE}; font-size:13px; line-height:1.5; margin:0; font-family:${BODY_FONT};">This is the only reminder I will send.</p>`;
  return sendGift("gift_reminder", p.recipientEmail, "Your gift is still waiting", "Your gift", content);
}

/** To the person, after they activate a program gift: the Bridge link comes from Marin by hand. */
export async function sendGiftProgramRedeemedEmail(p: { email: string; name?: string | null; programName: string }): Promise<boolean> {
  const content = `${giftHeading("You're in.")}
<p style="${P_STYLE}">Your gift is activated: <b style="color:${INK};">${esc(p.programName)}</b>.</p>
<p style="${P_STYLE}">I will email you the link to the program in the Bridge app within one business day. It has a video for every exercise.</p>`;
  return sendGift("gift_program_redeemed", p.email, "Your gift is activated", "Your gift", content);
}
