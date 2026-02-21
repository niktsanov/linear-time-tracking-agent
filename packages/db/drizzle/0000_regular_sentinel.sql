CREATE TYPE "public"."time_entry_source" AS ENUM('auto', 'manual');--> statement-breakpoint
CREATE TABLE "active_timers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"time_entry_id" uuid NOT NULL,
	"workspace_id" uuid NOT NULL,
	"linear_issue_id" text NOT NULL,
	"assignee_id" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "time_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"linear_issue_id" text NOT NULL,
	"issue_identifier" text,
	"issue_title" text,
	"assignee_id" text NOT NULL,
	"assignee_name" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"duration_seconds" integer,
	"source" time_entry_source DEFAULT 'manual' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"linear_organization_id" text NOT NULL,
	"name" text NOT NULL,
	"access_token" text NOT NULL,
	"refresh_token" text,
	"token_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "active_timers" ADD CONSTRAINT "active_timers_time_entry_id_time_entries_id_fk" FOREIGN KEY ("time_entry_id") REFERENCES "public"."time_entries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "active_timers" ADD CONSTRAINT "active_timers_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_entries" ADD CONSTRAINT "time_entries_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "active_timers_time_entry_id_idx" ON "active_timers" USING btree ("time_entry_id");--> statement-breakpoint
CREATE INDEX "active_timers_assignee_id_idx" ON "active_timers" USING btree ("assignee_id");--> statement-breakpoint
CREATE INDEX "active_timers_issue_id_idx" ON "active_timers" USING btree ("linear_issue_id");--> statement-breakpoint
CREATE INDEX "time_entries_issue_id_idx" ON "time_entries" USING btree ("linear_issue_id");--> statement-breakpoint
CREATE INDEX "time_entries_assignee_id_idx" ON "time_entries" USING btree ("assignee_id");--> statement-breakpoint
CREATE INDEX "time_entries_workspace_id_idx" ON "time_entries" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "time_entries_started_at_idx" ON "time_entries" USING btree ("started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "workspaces_linear_org_id_idx" ON "workspaces" USING btree ("linear_organization_id");