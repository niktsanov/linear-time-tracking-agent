import { eq, and, desc, gte, lte, sql, count, sum } from "drizzle-orm";
import { type Database } from "./client.js";
import { timeEntries, activeTimers } from "./schema.js";

export interface StartTimerParams {
  workspaceId: string;
  linearIssueId: string;
  issueIdentifier?: string;
  issueTitle?: string;
  assigneeId: string;
  assigneeName?: string;
  source: "auto" | "manual";
}

export async function startTimer(db: Database, params: StartTimerParams) {
  // Check if there's already an active timer for this user on this issue
  const existing = await getActiveTimer(
    db,
    params.workspaceId,
    params.linearIssueId,
    params.assigneeId
  );
  if (existing) {
    return { alreadyRunning: true, timer: existing };
  }

  const now = new Date();

  const [entry] = await db
    .insert(timeEntries)
    .values({
      workspaceId: params.workspaceId,
      linearIssueId: params.linearIssueId,
      issueIdentifier: params.issueIdentifier,
      issueTitle: params.issueTitle,
      assigneeId: params.assigneeId,
      assigneeName: params.assigneeName,
      startedAt: now,
      source: params.source,
    })
    .returning();

  const [timer] = await db
    .insert(activeTimers)
    .values({
      timeEntryId: entry.id,
      workspaceId: params.workspaceId,
      linearIssueId: params.linearIssueId,
      assigneeId: params.assigneeId,
      startedAt: now,
    })
    .returning();

  return { alreadyRunning: false, timer, entry };
}

export async function stopTimer(
  db: Database,
  workspaceId: string,
  linearIssueId: string,
  assigneeId: string
) {
  const timer = await getActiveTimer(
    db,
    workspaceId,
    linearIssueId,
    assigneeId
  );
  if (!timer) {
    return { wasRunning: false };
  }

  const now = new Date();
  const durationSeconds = Math.floor(
    (now.getTime() - timer.startedAt.getTime()) / 1000
  );

  const [updatedEntry] = await db
    .update(timeEntries)
    .set({ endedAt: now, durationSeconds })
    .where(eq(timeEntries.id, timer.timeEntryId))
    .returning();

  await db.delete(activeTimers).where(eq(activeTimers.id, timer.id));

  return { wasRunning: true, entry: updatedEntry, durationSeconds };
}

export async function stopAllTimersForAssignee(
  db: Database,
  workspaceId: string,
  assigneeId: string
) {
  const timers = await db
    .select()
    .from(activeTimers)
    .where(
      and(
        eq(activeTimers.workspaceId, workspaceId),
        eq(activeTimers.assigneeId, assigneeId)
      )
    );

  const now = new Date();
  const stopped: Array<{ entry: typeof timeEntries.$inferSelect; durationSeconds: number }> = [];

  for (const timer of timers) {
    const durationSeconds = Math.floor(
      (now.getTime() - timer.startedAt.getTime()) / 1000
    );

    const [updatedEntry] = await db
      .update(timeEntries)
      .set({ endedAt: now, durationSeconds })
      .where(eq(timeEntries.id, timer.timeEntryId))
      .returning();

    await db.delete(activeTimers).where(eq(activeTimers.id, timer.id));

    stopped.push({ entry: updatedEntry, durationSeconds });
  }

  return stopped;
}

export async function getActiveTimer(
  db: Database,
  workspaceId: string,
  linearIssueId: string,
  assigneeId: string
) {
  const [timer] = await db
    .select()
    .from(activeTimers)
    .where(
      and(
        eq(activeTimers.workspaceId, workspaceId),
        eq(activeTimers.linearIssueId, linearIssueId),
        eq(activeTimers.assigneeId, assigneeId)
      )
    )
    .limit(1);

  return timer ?? null;
}

export async function getActiveTimerForAssignee(
  db: Database,
  workspaceId: string,
  assigneeId: string
) {
  const timers = await db
    .select()
    .from(activeTimers)
    .where(
      and(
        eq(activeTimers.workspaceId, workspaceId),
        eq(activeTimers.assigneeId, assigneeId)
      )
    );

  return timers;
}

export async function getTimeEntriesForIssue(
  db: Database,
  linearIssueId: string
) {
  return db
    .select()
    .from(timeEntries)
    .where(eq(timeEntries.linearIssueId, linearIssueId))
    .orderBy(desc(timeEntries.startedAt));
}

export async function getTimeEntriesForUser(
  db: Database,
  assigneeId: string,
  options?: { from?: Date; to?: Date }
) {
  const conditions = [eq(timeEntries.assigneeId, assigneeId)];
  if (options?.from) conditions.push(gte(timeEntries.startedAt, options.from));
  if (options?.to) conditions.push(lte(timeEntries.startedAt, options.to));

  return db
    .select()
    .from(timeEntries)
    .where(and(...conditions))
    .orderBy(desc(timeEntries.startedAt));
}

export interface TimeEntriesFilter {
  workspaceId?: string;
  assigneeId?: string;
  linearIssueId?: string;
  from?: Date;
  to?: Date;
}

export async function getTimeEntries(db: Database, filter: TimeEntriesFilter) {
  const conditions = [];
  if (filter.workspaceId)
    conditions.push(eq(timeEntries.workspaceId, filter.workspaceId));
  if (filter.assigneeId)
    conditions.push(eq(timeEntries.assigneeId, filter.assigneeId));
  if (filter.linearIssueId)
    conditions.push(eq(timeEntries.linearIssueId, filter.linearIssueId));
  if (filter.from) conditions.push(gte(timeEntries.startedAt, filter.from));
  if (filter.to) conditions.push(lte(timeEntries.startedAt, filter.to));

  return db
    .select()
    .from(timeEntries)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(timeEntries.startedAt));
}

export async function getTimeEntriesSummary(
  db: Database,
  filter: TimeEntriesFilter,
  groupBy: "day" | "user" | "issue" = "issue"
) {
  const conditions = [];
  if (filter.workspaceId)
    conditions.push(eq(timeEntries.workspaceId, filter.workspaceId));
  if (filter.assigneeId)
    conditions.push(eq(timeEntries.assigneeId, filter.assigneeId));
  if (filter.linearIssueId)
    conditions.push(eq(timeEntries.linearIssueId, filter.linearIssueId));
  if (filter.from) conditions.push(gte(timeEntries.startedAt, filter.from));
  if (filter.to) conditions.push(lte(timeEntries.startedAt, filter.to));

  const whereClause =
    conditions.length > 0 ? and(...conditions) : undefined;

  if (groupBy === "issue") {
    return db
      .select({
        linearIssueId: timeEntries.linearIssueId,
        issueIdentifier: timeEntries.issueIdentifier,
        issueTitle: timeEntries.issueTitle,
        totalSeconds: sum(timeEntries.durationSeconds).as("total_seconds"),
        entryCount: count().as("entry_count"),
      })
      .from(timeEntries)
      .where(whereClause)
      .groupBy(
        timeEntries.linearIssueId,
        timeEntries.issueIdentifier,
        timeEntries.issueTitle
      )
      .orderBy(desc(sql`total_seconds`));
  }

  if (groupBy === "user") {
    return db
      .select({
        assigneeId: timeEntries.assigneeId,
        assigneeName: timeEntries.assigneeName,
        totalSeconds: sum(timeEntries.durationSeconds).as("total_seconds"),
        entryCount: count().as("entry_count"),
      })
      .from(timeEntries)
      .where(whereClause)
      .groupBy(timeEntries.assigneeId, timeEntries.assigneeName)
      .orderBy(desc(sql`total_seconds`));
  }

  // groupBy === "day"
  return db
    .select({
      day: sql<string>`date_trunc('day', ${timeEntries.startedAt})`.as("day"),
      totalSeconds: sum(timeEntries.durationSeconds).as("total_seconds"),
      entryCount: count().as("entry_count"),
    })
    .from(timeEntries)
    .where(whereClause)
    .groupBy(sql`date_trunc('day', ${timeEntries.startedAt})`)
    .orderBy(desc(sql`day`));
}
