import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  pgEnum,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const sourceEnum = pgEnum("time_entry_source", ["auto", "manual"]);

export const workspaces = pgTable(
  "workspaces",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    linearOrganizationId: text("linear_organization_id").notNull(),
    name: text("name").notNull(),
    accessToken: text("access_token").notNull(),
    refreshToken: text("refresh_token"),
    tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("workspaces_linear_org_id_idx").on(
      table.linearOrganizationId
    ),
  ]
);

export const timeEntries = pgTable(
  "time_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id),
    linearIssueId: text("linear_issue_id").notNull(),
    issueIdentifier: text("issue_identifier"),
    issueTitle: text("issue_title"),
    assigneeId: text("assignee_id").notNull(),
    assigneeName: text("assignee_name"),
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    durationSeconds: integer("duration_seconds"),
    source: sourceEnum("source").notNull().default("manual"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("time_entries_issue_id_idx").on(table.linearIssueId),
    index("time_entries_assignee_id_idx").on(table.assigneeId),
    index("time_entries_workspace_id_idx").on(table.workspaceId),
    index("time_entries_started_at_idx").on(table.startedAt),
  ]
);

export const activeTimers = pgTable(
  "active_timers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    timeEntryId: uuid("time_entry_id")
      .notNull()
      .references(() => timeEntries.id),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id),
    linearIssueId: text("linear_issue_id").notNull(),
    assigneeId: text("assignee_id").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("active_timers_time_entry_id_idx").on(table.timeEntryId),
    index("active_timers_assignee_id_idx").on(table.assigneeId),
    index("active_timers_issue_id_idx").on(table.linearIssueId),
  ]
);
