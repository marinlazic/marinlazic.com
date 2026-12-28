CREATE TABLE "program_checks" (
	"id" serial PRIMARY KEY NOT NULL,
	"token" varchar(64) NOT NULL,
	"email" varchar(320) NOT NULL,
	"name" varchar(100),
	"lead_id" integer,
	"reads" integer DEFAULT 0 NOT NULL,
	"answers" jsonb,
	"program" jsonb,
	"report" jsonb,
	"reported_at" timestamp with time zone,
	"emailed_at" timestamp with time zone,
	"wanted_at" timestamp with time zone,
	"utm_source" varchar(200),
	"utm_medium" varchar(200),
	"utm_campaign" varchar(200),
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "program_checks_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE INDEX "program_checks_email_idx" ON "program_checks" USING btree ("email");