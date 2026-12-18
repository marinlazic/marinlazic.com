CREATE TABLE "app_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" varchar(320) NOT NULL,
	"name" varchar(200),
	"status" varchar(30) DEFAULT 'active' NOT NULL,
	"stripe_customer_id" varchar(255),
	"stripe_subscription_id" varchar(255),
	"current_period_end" timestamp with time zone,
	"cancel_at_period_end" boolean DEFAULT false NOT NULL,
	"intake" jsonb,
	"intake_at" timestamp with time zone,
	"setup_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_members_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE INDEX "app_members_subscription_idx" ON "app_members" USING btree ("stripe_subscription_id");