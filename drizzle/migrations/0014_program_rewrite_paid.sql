ALTER TABLE "program_checks" ADD COLUMN "paid_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "program_checks" ADD COLUMN "stripe_session_id" varchar(255);--> statement-breakpoint
ALTER TABLE "program_checks" ADD COLUMN "rewrite_answers" jsonb;