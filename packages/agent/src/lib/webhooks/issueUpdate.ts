import { LinearClient } from "@linear/sdk";
import { createDb } from "@linear-time-tracker/db/client";
import {
  startTimer,
  stopTimer,
} from "@linear-time-tracker/db/queries";
import { workspaces } from "@linear-time-tracker/db/schema";
import { eq } from "drizzle-orm";
import type { Env } from "../../env.js";

interface IssueUpdatePayload {
  organizationId: string;
  action: string;
  data: {
    id: string;
    identifier: string;
    title: string;
    assigneeId?: string;
    stateId?: string;
  };
  updatedFrom?: {
    stateId?: string;
  };
}

export async function handleIssueUpdate(
  payload: IssueUpdatePayload,
  env: Env,
  ctx: ExecutionContext
) {
  // Only handle status changes
  if (payload.action !== "update" || !payload.updatedFrom?.stateId) {
    return new Response("OK", { status: 200 });
  }

  const { organizationId, data } = payload;

  // Need an assignee to track time against
  if (!data.assigneeId) {
    return new Response("OK", { status: 200 });
  }

  const db = createDb(env.DATABASE_URL);

  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.linearOrganizationId, organizationId))
    .limit(1);

  if (!workspace) {
    return new Response("OK", { status: 200 });
  }

  const linearClient = new LinearClient({
    accessToken: workspace.accessToken,
  });

  // Resolve the new state to check its type
  if (!data.stateId) {
    return new Response("OK", { status: 200 });
  }

  const state = await linearClient.workflowState(data.stateId);
  if (!state) {
    return new Response("OK", { status: 200 });
  }

  const stateType = state.type;

  if (stateType === "started") {
    // Auto-start timer
    const assignee = await linearClient.user(data.assigneeId);
    await startTimer(db, {
      workspaceId: workspace.id,
      linearIssueId: data.id,
      issueIdentifier: data.identifier,
      issueTitle: data.title,
      assigneeId: data.assigneeId,
      assigneeName: assignee.name,
      source: "auto",
    });
  } else if (stateType === "completed" || stateType === "canceled") {
    // Auto-stop timer
    await stopTimer(db, workspace.id, data.id, data.assigneeId);
  }

  return new Response("OK", { status: 200 });
}
