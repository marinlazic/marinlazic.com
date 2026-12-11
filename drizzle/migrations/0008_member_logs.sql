CREATE TABLE "member_session_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"member_id" integer NOT NULL,
	"program_id" integer NOT NULL,
	"week" integer NOT NULL,
	"day" integer NOT NULL,
	"sleep" integer,
	"energy" integer,
	"soreness" integer,
	"note" varchar(300),
	"finished_on" varchar(10) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "member_set_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"member_id" integer NOT NULL,
	"program_id" integer NOT NULL,
	"week" integer NOT NULL,
	"day" integer NOT NULL,
	"code" varchar(8) NOT NULL,
	"set_index" integer NOT NULL,
	"kg" real,
	"reps" integer,
	"done_on" varchar(10) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "member_session_logs_slot_idx" ON "member_session_logs" USING btree ("program_id","week","day");--> statement-breakpoint
CREATE INDEX "member_session_logs_member_idx" ON "member_session_logs" USING btree ("member_id");--> statement-breakpoint
CREATE UNIQUE INDEX "member_set_logs_slot_idx" ON "member_set_logs" USING btree ("program_id","week","day","code","set_index");--> statement-breakpoint
CREATE INDEX "member_set_logs_member_idx" ON "member_set_logs" USING btree ("member_id");