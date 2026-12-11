ALTER TABLE "member_programs" ADD COLUMN "weekly_sent" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "member_programs" ADD COLUMN "report_sent_at" timestamp with time zone;