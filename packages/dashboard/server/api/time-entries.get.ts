import { createDb } from "@linear-time-tracker/db/client";
import {
  getTimeEntries,
  getTimeEntriesSummary,
} from "@linear-time-tracker/db/queries";

export default defineEventHandler(async (event) => {
  const databaseUrl =
    useRuntimeConfig().databaseUrl || process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw createError({
      statusCode: 500,
      statusMessage: "DATABASE_URL is not configured",
    });
  }

  const db = createDb(databaseUrl);

  const query = getQuery(event);
  const {
    workspaceId,
    assigneeId,
    linearIssueId,
    from,
    to,
    groupBy,
  } = query as Record<string, string | undefined>;

  const filter = {
    workspaceId,
    assigneeId,
    linearIssueId,
    from: from ? new Date(from) : undefined,
    to: to ? new Date(to) : undefined,
  };

  if (groupBy && ["day", "user", "issue"].includes(groupBy)) {
    const summary = await getTimeEntriesSummary(
      db,
      filter,
      groupBy as "day" | "user" | "issue"
    );
    return { data: summary, grouped: true };
  }

  const entries = await getTimeEntries(db, filter);
  return { data: entries, grouped: false };
});
