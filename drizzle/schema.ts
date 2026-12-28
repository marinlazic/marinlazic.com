import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

// Postgres schema (Neon on Vercel). Timestamps are stored with time zone.

export const userRole = pgEnum("user_role", ["user", "admin"]);
export const leadStatus = pgEnum("lead_status", [
  "new",
  "contacted",
  "applied",
  "converted",
  "archived",
]);

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("open_id", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("login_method", { length: 64 }),
  role: userRole("role").default("user").notNull(),
  createdAt: ts("created_at").defaultNow().notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
  lastSignedIn: ts("last_signed_in").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  name: varchar("name", { length: 200 }),
  source: varchar("source", { length: 100 }).default("direct"),
  message: text("message"),
  status: leadStatus("status").default("new").notNull(),
  notes: text("notes"),
  // Purchase details, set by the Stripe webhook.
  stripeSessionId: varchar("stripe_session_id", { length: 255 }),
  stripePaymentIntent: varchar("stripe_payment_intent", { length: 255 }),
  product: varchar("product", { length: 100 }),
  amountCents: integer("amount_cents"),
  currency: varchar("currency", { length: 3 }),
  paidAt: ts("paid_at"),
  // CRM fields used by the dashboard.
  followUpAt: ts("follow_up_at"),
  lastContactedAt: ts("last_contacted_at"),
  tags: text("tags").array(),
  createdAt: ts("created_at").defaultNow().notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, table => [
  index("leads_email_idx").on(table.email),
  index("leads_created_at_idx").on(table.createdAt),
]);

export type Lead = typeof leads.$inferSelect;
export type InsertLead = typeof leads.$inferInsert;

/** Timestamped notes on a lead, written from the dashboard. */
export const leadNotes = pgTable("lead_notes", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: ts("created_at").defaultNow().notNull(),
}, table => [index("lead_notes_lead_id_idx").on(table.leadId)]);

export type LeadNote = typeof leadNotes.$inferSelect;
export type InsertLeadNote = typeof leadNotes.$inferInsert;

/**
 * Every email the site sends through Resend: results, confirmations,
 * reminders and owner alerts. Lets the dashboard show what each person
 * received and how many emails go out each day.
 */
export const emailLog = pgTable("email_log", {
  id: serial("id").primaryKey(),
  toEmail: varchar("to_email", { length: 320 }).notNull(),
  kind: varchar("kind", { length: 60 }).notNull(),
  subject: varchar("subject", { length: 300 }).notNull(),
  providerId: varchar("provider_id", { length: 120 }),
  status: varchar("status", { length: 20 }).notNull().default("sent"),
  error: text("error"),
  createdAt: ts("created_at").defaultNow().notNull(),
}, table => [
  index("email_log_created_at_idx").on(table.createdAt),
  index("email_log_to_email_idx").on(table.toEmail),
]);

export type EmailLog = typeof emailLog.$inferSelect;
export type InsertEmailLog = typeof emailLog.$inferInsert;

export const analyticsEvents = pgTable("analytics_events", {
  id: serial("id").primaryKey(),
  eventType: varchar("event_type", { length: 100 }).notNull(),
  eventData: text("event_data"),
  sessionId: varchar("session_id", { length: 100 }),
  userAgent: varchar("user_agent", { length: 500 }),
  referrer: varchar("referrer", { length: 500 }),
  createdAt: ts("created_at").defaultNow().notNull(),
}, table => [
  index("analytics_events_created_at_idx").on(table.createdAt),
  index("analytics_events_type_created_at_idx").on(table.eventType, table.createdAt),
]);

export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type InsertAnalyticsEvent = typeof analyticsEvents.$inferInsert;

export const applications = pgTable("applications", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  q1_90day_goal: text("q1_90day_goal").notNull(),
  q2_obstacle: text("q2_obstacle").notNull(),
  q3_investment: varchar("q3_investment", { length: 50 }).notNull(),
  q4_anything_else: text("q4_anything_else"),
  assessmentData: text("assessment_data"),
  utmSource: varchar("utm_source", { length: 200 }),
  utmMedium: varchar("utm_medium", { length: 200 }),
  utmCampaign: varchar("utm_campaign", { length: 200 }),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export type Application = typeof applications.$inferSelect;
export type InsertApplication = typeof applications.$inferInsert;

export const assessmentProgress = pgTable("assessment_progress", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  name: varchar("name", { length: 200 }),
  answers: text("answers"), // JSON stringified partial answers
  resumeToken: varchar("resume_token", { length: 64 }).notNull().unique(),
  totalQuestions: integer("total_questions").default(0),
  answeredCount: integer("answered_count").default(0),
  completed: boolean("completed").default(false).notNull(),
  notifiedAt: ts("notified_at"),
  reminderSentAt: ts("reminder_sent_at"),
  utmSource: varchar("utm_source", { length: 200 }),
  utmMedium: varchar("utm_medium", { length: 200 }),
  utmCampaign: varchar("utm_campaign", { length: 200 }),
  lastActivityAt: ts("last_activity_at").defaultNow().notNull(),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export type AssessmentProgress = typeof assessmentProgress.$inferSelect;
export type InsertAssessmentProgress = typeof assessmentProgress.$inferInsert;

/** A completed assessment with its saved report, reachable at /report/<token>. */
export const assessmentReports = pgTable("assessment_reports", {
  id: serial("id").primaryKey(),
  token: varchar("token", { length: 64 }).notNull().unique(),
  email: varchar("email", { length: 320 }).notNull(),
  name: varchar("name", { length: 200 }),
  answers: jsonb("answers").$type<Record<string, unknown>>().notNull(),
  scores: jsonb("scores").$type<Record<string, unknown>>().notNull(),
  analysis: text("analysis").notNull(),
  pdfKey: varchar("pdf_key", { length: 255 }),
  utmSource: varchar("utm_source", { length: 200 }),
  utmMedium: varchar("utm_medium", { length: 200 }),
  utmCampaign: varchar("utm_campaign", { length: 200 }),
  expiresAt: ts("expires_at").notNull(),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export type AssessmentReport = typeof assessmentReports.$inferSelect;
export type InsertAssessmentReport = typeof assessmentReports.$inferInsert;

/** Small key value store for things set from the dashboard, such as the Gmail connection. */
export const appSettings = pgTable("app_settings", {
  key: varchar("key", { length: 100 }).primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull(),
});

/**
 * One email or call between Marin and a contact, read from Gmail (origin
 * gmail), logged by hand in the dashboard (manual) or loaded once from the
 * earlier Gmail read (import). Forms, applications, purchases and the
 * site's own emails are not stored here; they come from their own tables.
 */
export const conversationEvents = pgTable("conversation_events", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  kind: varchar("kind", { length: 20 }).notNull(), // sent | reply | purchase | auto
  channel: varchar("channel", { length: 20 }).notNull().default("email"), // email | call | message
  at: ts("at").notNull(),
  subject: varchar("subject", { length: 300 }),
  snippet: text("snippet"),
  origin: varchar("origin", { length: 20 }).notNull(), // gmail | manual | import
  // True on an email Marin sent in which he said he would come back to them:
  // the ball stays with him even though he wrote last.
  promise: boolean("promise").notNull().default(false),
  externalId: varchar("external_id", { length: 120 }),
  threadId: varchar("thread_id", { length: 120 }),
  createdAt: ts("created_at").defaultNow().notNull(),
}, table => [
  index("conversation_events_email_idx").on(table.email),
  index("conversation_events_at_idx").on(table.at),
  uniqueIndex("conversation_events_external_idx").on(table.origin, table.externalId),
]);

export type ConversationEvent = typeof conversationEvents.$inferSelect;

/** Where each contact stands and the reply drafted for Marin, refreshed by the daily job. */
export const contactFollowups = pgTable("contact_followups", {
  email: varchar("email", { length: 320 }).primaryKey(),
  stage: varchar("stage", { length: 30 }).notNull(),
  priority: varchar("priority", { length: 10 }).notNull(),
  nextAction: text("next_action"),
  draftSubject: varchar("draft_subject", { length: 300 }),
  draftBody: text("draft_body"),
  basis: varchar("basis", { length: 64 }),
  draftedAt: ts("drafted_at"),
  updatedAt: ts("updated_at").defaultNow().notNull(),
});

export type ContactFollowup = typeof contactFollowups.$inferSelect;

/**
 * A paying subscriber to a plan sold on the site (Basic).
 * One row per email. Stripe is the source of truth; status and the period
 * end are copied here by the webhook, on sign in and by the daily job.
 */
export const members = pgTable("members", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  name: varchar("name", { length: 200 }),
  plan: varchar("plan", { length: 40 }).notNull().default("basic"),
  status: varchar("status", { length: 30 }).notNull().default("active"),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
  currentPeriodEnd: ts("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  syncedAt: ts("synced_at"),
  // The 14 day guarantee: set when the first payment was refunded. Once per person.
  refundedAt: ts("refunded_at"),
  // Why they cancelled or asked for a refund, if they said.
  cancelReason: varchar("cancel_reason", { length: 500 }),
  createdAt: ts("created_at").defaultNow().notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, table => [
  index("members_subscription_idx").on(table.stripeSubscriptionId),
]);

/**
 * 1:1 online coaching clients who paid through the site.
 * One row per person. intake holds the start questions once answered.
 */
export const coachingClients = pgTable("coaching_clients", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  name: varchar("name", { length: 200 }),
  status: varchar("status", { length: 30 }).notNull().default("active"),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
  currentPeriodEnd: ts("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  intake: jsonb("intake").$type<Record<string, unknown>>(),
  intakeAt: ts("intake_at"),
  createdAt: ts("created_at").defaultNow().notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, table => [
  index("coaching_clients_subscription_idx").on(table.stripeSubscriptionId),
]);

export type CoachingClient = typeof coachingClients.$inferSelect;

/**
 * Programs in the app members who paid through the site (shared/appPlan.ts).
 * One row per person. intake holds the program pick once answered.
 * setupAt is when Marin marked the Bridge invite as sent.
 */
export const appMembers = pgTable("app_members", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  name: varchar("name", { length: 200 }),
  status: varchar("status", { length: 30 }).notNull().default("active"),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
  currentPeriodEnd: ts("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  intake: jsonb("intake").$type<Record<string, unknown>>(),
  intakeAt: ts("intake_at"),
  setupAt: ts("setup_at"),
  createdAt: ts("created_at").defaultNow().notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, table => [
  index("app_members_subscription_idx").on(table.stripeSubscriptionId),
]);

export type AppMember = typeof appMembers.$inferSelect;

export type Member = typeof members.$inferSelect;
export type InsertMember = typeof members.$inferInsert;

/**
 * A Basic member's answers and the 4 week program built from them.
 * One row per block. The newest row is the current program. The PDF is
 * rendered from this row on demand, so nothing is stored as a file.
 */
export const memberPrograms = pgTable("member_programs", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").notNull(),
  block: integer("block").notNull().default(1),
  goals: jsonb("goals").$type<Record<string, unknown>>().notNull(),
  program: jsonb("program").$type<Record<string, unknown>>().notNull(),
  emailedAt: ts("emailed_at"),
  checkinSentAt: ts("checkin_sent_at"),
  // The last weekly progress email sent for this block (1 to 3). 0 = none yet.
  weeklySent: integer("weekly_sent").notNull().default(0),
  // When the end of block report went out.
  reportSentAt: ts("report_sent_at"),
  createdAt: ts("created_at").defaultNow().notNull(),
}, table => [
  index("member_programs_member_idx").on(table.memberId),
]);

export type MemberProgram = typeof memberPrograms.$inferSelect;

/**
 * Basic tracker: one row per set a member ticks on the site.
 * week is 1 to 4, day is the index of the training day in the program (0 based),
 * code is the exercise code (A1, B2). doneOn is the member's own date, YYYY-MM-DD.
 */
export const memberSetLogs = pgTable("member_set_logs", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").notNull(),
  programId: integer("program_id").notNull(),
  week: integer("week").notNull(),
  day: integer("day").notNull(),
  code: varchar("code", { length: 8 }).notNull(),
  setIndex: integer("set_index").notNull(),
  kg: real("kg"),
  reps: integer("reps"),
  doneOn: varchar("done_on", { length: 10 }).notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, table => [
  uniqueIndex("member_set_logs_slot_idx").on(table.programId, table.week, table.day, table.code, table.setIndex),
  index("member_set_logs_member_idx").on(table.memberId),
]);

/** Basic tracker: a finished session with how the member felt (1 to 5). */
export const memberSessionLogs = pgTable("member_session_logs", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").notNull(),
  programId: integer("program_id").notNull(),
  week: integer("week").notNull(),
  day: integer("day").notNull(),
  sleep: integer("sleep"),
  energy: integer("energy"),
  soreness: integer("soreness"),
  note: varchar("note", { length: 300 }),
  finishedOn: varchar("finished_on", { length: 10 }).notNull(),
  createdAt: ts("created_at").defaultNow().notNull(),
}, table => [
  uniqueIndex("member_session_logs_slot_idx").on(table.programId, table.week, table.day),
  index("member_session_logs_member_idx").on(table.memberId),
]);

export type MemberSetLog = typeof memberSetLogs.$inferSelect;
export type MemberSessionLog = typeof memberSessionLogs.$inferSelect;

/**
 * Gift vouchers (Christmas 2026). One row per paid gift. See shared/gifts.ts.
 * The code is what the person types at /redeem.
 */
export const giftVouchers = pgTable("gift_vouchers", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  gift: varchar("gift", { length: 20 }).notNull(),
  programSlug: varchar("program_slug", { length: 120 }),
  amountCents: integer("amount_cents").notNull(),
  currency: varchar("currency", { length: 8 }).notNull().default("aud"),
  buyerEmail: varchar("buyer_email", { length: 320 }).notNull(),
  buyerName: varchar("buyer_name", { length: 200 }),
  recipientName: varchar("recipient_name", { length: 120 }).notNull(),
  recipientEmail: varchar("recipient_email", { length: 320 }).notNull(),
  message: varchar("message", { length: 300 }),
  // Buyer ticked "also email it to them on Christmas morning".
  sendChristmas: boolean("send_christmas").notNull().default(false),
  stripeSessionId: varchar("stripe_session_id", { length: 255 }).notNull().unique(),
  stripePaymentIntent: varchar("stripe_payment_intent", { length: 255 }),
  // paid, redeemed, refunded
  status: varchar("status", { length: 20 }).notNull().default("paid"),
  expiresAt: ts("expires_at").notNull(),
  welcomeAt: ts("welcome_at").notNull(),
  buyerEmailedAt: ts("buyer_emailed_at"),
  christmasSentAt: ts("christmas_sent_at"),
  welcomeSentAt: ts("welcome_sent_at"),
  reminderSentAt: ts("reminder_sent_at"),
  redeemedAt: ts("redeemed_at"),
  redeemedEmail: varchar("redeemed_email", { length: 320 }),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export type GiftVoucher = typeof giftVouchers.$inferSelect;

/**
 * One person on /program-check. The row is made when they leave their email;
 * the program and the report are added when they send a program. The uploaded
 * file itself is never stored.
 */
export const programChecks = pgTable("program_checks", {
  id: serial("id").primaryKey(),
  token: varchar("token", { length: 64 }).notNull().unique(),
  email: varchar("email", { length: 320 }).notNull(),
  name: varchar("name", { length: 100 }),
  leadId: integer("lead_id"),
  // How many times a file or text was read, so one link cannot run up the AI bill.
  reads: integer("reads").notNull().default(0),
  answers: jsonb("answers").$type<Record<string, unknown>>(),
  program: jsonb("program").$type<Record<string, unknown>>(),
  report: jsonb("report").$type<Record<string, unknown>>(),
  reportedAt: ts("reported_at"),
  emailedAt: ts("emailed_at"),
  // Tapped "Write it for me".
  wantedAt: ts("wanted_at"),
  // Paid for the rewrite on Stripe.
  paidAt: ts("paid_at"),
  stripeSessionId: varchar("stripe_session_id", { length: 255 }),
  // Their answers to REWRITE_QUESTIONS (shared/programCheck.ts), after paying.
  rewriteAnswers: jsonb("rewrite_answers").$type<Record<string, string>>(),
  utmSource: varchar("utm_source", { length: 200 }),
  utmMedium: varchar("utm_medium", { length: 200 }),
  utmCampaign: varchar("utm_campaign", { length: 200 }),
  expiresAt: ts("expires_at").notNull(),
  createdAt: ts("created_at").defaultNow().notNull(),
}, table => [index("program_checks_email_idx").on(table.email)]);

export type ProgramCheck = typeof programChecks.$inferSelect;
