import { LinearClient } from "@linear/sdk";
import { createDb } from "@linear-time-tracker/db/client";
import {
  startTimer,
  stopTimer,
  getActiveTimer,
  getActiveTimerForAssignee,
} from "@linear-time-tracker/db/queries";
import type { Env } from "../../env.js";
import { parseCommand, formatDuration } from "../timeTracking.js";

interface AgentSessionPayload {
  organizationId: string;
  appUserId: string;
  agentSession: {
    id: string;
    issue: {
      id: string;
      identifier: string;
      title: string;
    };
    comment?: {
      body?: string;
    };
  };
}

async function sendActivity(
  linearClient: LinearClient,
  agentSessionId: string,
  type: "thought" | "response" | "elicitation",
  message: string
) {
  await linearClient.client.rawRequest(
    `mutation AgentActivityCreate($input: AgentActivityCreateInput!) {
      agentActivityCreate(input: $input) {
        success
      }
    }`,
    {
      input: {
        agentSessionId,
        content: {
          type,
          body: message,
        },
      },
    }
  );
}

export async function handleAgentSession(
  payload: AgentSessionPayload,
  env: Env,
  ctx: ExecutionContext
) {
  const { organizationId, appUserId, agentSession } = payload;
  const sessionId = agentSession.id;
  const issueId = agentSession.issue.id;
  const issueIdentifier = agentSession.issue.identifier;
  const issueTitle = agentSession.issue.title;
  const commentBody = agentSession.comment?.body ?? "";

  console.log("Agent session event:", { sessionId, issueId, appUserId, commentBody });

  const db = createDb(env.DATABASE_URL);

  // Look up workspace
  const { workspaces } = await import("@linear-time-tracker/db/schema");
  const { eq } = await import("drizzle-orm");
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.linearOrganizationId, organizationId))
    .limit(1);

  if (!workspace) {
    console.error("Workspace not found for org:", organizationId);
    return new Response("Workspace not found", { status: 404 });
  }

  const linearClient = new LinearClient({
    accessToken: workspace.accessToken,
  });

  // Emit thought immediately (Linear requires activity within 10s)
  await sendActivity(linearClient, sessionId, "thought", "Processing your request...");

  // Get user details for the assignee name
  const user = await linearClient.user(appUserId);

  const command = parseCommand(commentBody);
  console.log("Parsed command:", command, "from:", commentBody);

  switch (command) {
    case "start": {
      const result = await startTimer(db, {
        workspaceId: workspace.id,
        linearIssueId: issueId,
        issueIdentifier,
        issueTitle,
        assigneeId: appUserId,
        assigneeName: user.name,
        source: "manual",
      });

      if (result.alreadyRunning) {
        const elapsed = Math.floor(
          (Date.now() - result.timer!.startedAt.getTime()) / 1000
        );
        await sendActivity(
          linearClient,
          sessionId,
          "response",
          `Timer is already running for this issue (${formatDuration(elapsed)} elapsed).`
        );
      } else {
        await sendActivity(
          linearClient,
          sessionId,
          "response",
          `Timer started for **${issueIdentifier}** (${issueTitle}).`
        );
      }
      break;
    }

    case "stop": {
      const result = await stopTimer(db, workspace.id, issueId, appUserId);

      if (!result.wasRunning) {
        await sendActivity(
          linearClient,
          sessionId,
          "response",
          "No active timer found for this issue."
        );
      } else {
        await sendActivity(
          linearClient,
          sessionId,
          "response",
          `Timer stopped for **${issueIdentifier}**. Duration: **${formatDuration(result.durationSeconds!)}**.`
        );
      }
      break;
    }

    case "status": {
      const activeTimer = await getActiveTimer(
        db,
        workspace.id,
        issueId,
        appUserId
      );

      if (activeTimer) {
        const elapsed = Math.floor(
          (Date.now() - activeTimer.startedAt.getTime()) / 1000
        );
        await sendActivity(
          linearClient,
          sessionId,
          "response",
          `Timer is running for **${issueIdentifier}**: ${formatDuration(elapsed)} elapsed.`
        );
      } else {
        const allTimers = await getActiveTimerForAssignee(
          db,
          workspace.id,
          appUserId
        );
        if (allTimers.length > 0) {
          const timerList = allTimers
            .map((t) => {
              const elapsed = Math.floor(
                (Date.now() - t.startedAt.getTime()) / 1000
              );
              return `- Issue \`${t.linearIssueId}\`: ${formatDuration(elapsed)}`;
            })
            .join("\n");
          await sendActivity(
            linearClient,
            sessionId,
            "response",
            `No active timer on this issue, but you have ${allTimers.length} timer(s) running:\n${timerList}`
          );
        } else {
          await sendActivity(
            linearClient,
            sessionId,
            "response",
            "No active timers."
          );
        }
      }
      break;
    }

    default: {
      await sendActivity(
        linearClient,
        sessionId,
        "elicitation",
        "I can help you track time! Available commands:\n- **start** - Start a timer for this issue\n- **stop** - Stop the timer for this issue\n- **status** - Check your active timers"
      );
    }
  }

  return new Response("OK", { status: 200 });
}
