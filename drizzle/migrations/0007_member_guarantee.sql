ALTER TABLE "members" ADD COLUMN "refunded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "cancel_reason" varchar(500);