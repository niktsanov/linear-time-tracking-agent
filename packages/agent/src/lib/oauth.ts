import { LinearClient } from "@linear/sdk";
import { createDb } from "@linear-time-tracker/db/client";
import { workspaces } from "@linear-time-tracker/db/schema";
import { eq } from "drizzle-orm";
import type { Env } from "../env.js";

const LINEAR_AUTH_URL = "https://linear.app/oauth/authorize";
const LINEAR_TOKEN_URL = "https://api.linear.app/oauth/token";

export function handleAuthorize(env: Env): Response {
  const params = new URLSearchParams({
    client_id: env.LINEAR_CLIENT_ID,
    response_type: "code",
    redirect_uri: `${env.WORKER_URL}/oauth/callback`,
    scope: "read,write,app:assignable,app:mentionable",
    actor: "app",
    prompt: "consent",
  });

  return Response.redirect(`${LINEAR_AUTH_URL}?${params.toString()}`, 302);
}

export async function handleCallback(
  request: Request,
  env: Env
): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    return new Response("Missing authorization code", { status: 400 });
  }

  // Exchange code for tokens
  const tokenResponse = await fetch(LINEAR_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: env.LINEAR_CLIENT_ID,
      client_secret: env.LINEAR_CLIENT_SECRET,
      redirect_uri: `${env.WORKER_URL}/oauth/callback`,
    }),
  });

  if (!tokenResponse.ok) {
    const text = await tokenResponse.text();
    return new Response(`Token exchange failed: ${text}`, { status: 500 });
  }

  const tokens = (await tokenResponse.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  const linearClient = new LinearClient({
    accessToken: tokens.access_token,
  });

  // Get organization info
  const org = await linearClient.organization;

  const db = createDb(env.DATABASE_URL);

  const tokenExpiresAt = tokens.expires_in
    ? new Date(Date.now() + tokens.expires_in * 1000)
    : null;

  // Upsert workspace
  await db
    .insert(workspaces)
    .values({
      linearOrganizationId: org.id,
      name: org.name,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? null,
      tokenExpiresAt,
    })
    .onConflictDoUpdate({
      target: workspaces.linearOrganizationId,
      set: {
        name: org.name,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? null,
        tokenExpiresAt,
        updatedAt: new Date(),
      },
    });

  // Register webhook for issue updates
  try {
    await linearClient.createWebhook({
      url: `${env.WORKER_URL}/webhook`,
      resourceTypes: ["Issue"],
      label: "Time Tracker Agent",
    });
  } catch {
    // Webhook may already exist, that's fine
  }

  return new Response(
    `<html><body><h1>Success!</h1><p>Linear Time Tracker installed for <strong>${org.name}</strong>.</p></body></html>`,
    { headers: { "Content-Type": "text/html" } }
  );
}

export async function getWorkspaceByOrgId(env: Env, orgId: string) {
  const db = createDb(env.DATABASE_URL);
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.linearOrganizationId, orgId))
    .limit(1);
  return workspace ?? null;
}
