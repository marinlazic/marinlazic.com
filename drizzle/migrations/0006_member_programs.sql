CREATE TABLE "member_programs" (
	"id" serial PRIMARY KEY NOT NULL,
	"member_id" integer NOT NULL,
	"block" integer DEFAULT 1 NOT NULL,
	"goals" jsonb NOT NULL,
	"program" jsonb NOT NULL,
	"emailed_at" timestamp with time zone,
	"checkin_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "member_programs_member_idx" ON "member_programs" USING btree ("member_id");