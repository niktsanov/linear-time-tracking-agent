import { LinearClient } from "@linear/sdk";
import type { Env } from "./env.js";
import { handleAuthorize, handleCallback } from "./lib/oauth.js";
import { handleAgentSession } from "./lib/webhooks/agentSession.js";
import { handleIssueUpdate } from "./lib/webhooks/issueUpdate.js";

async function verifyWebhookSignature(
  body: string,
  signature: string | null,
  secret: string
): Promise<boolean> {
  if (!signature) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  const computed = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return computed === signature;
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    // OAuth routes
    if (url.pathname === "/oauth/authorize") {
      return handleAuthorize(env);
    }

    if (url.pathname === "/oauth/callback") {
      return handleCallback(request, env);
    }

    // Webhook route
    if (url.pathname === "/webhook" && request.method === "POST") {
      const body = await request.text();
      const signature = request.headers.get("linear-signature");

      const valid = await verifyWebhookSignature(
        body,
        signature,
        env.LINEAR_WEBHOOK_SECRET
      );

      if (!valid) {
        return new Response("Invalid signature", { status: 401 });
      }

      const payload = JSON.parse(body);
      const eventType = payload.type;

      // Use waitUntil for async processing so we return 200 immediately
      if (eventType === "AgentSessionEvent") {
        ctx.waitUntil(
          handleAgentSession(payload, env, ctx).catch((err) =>
            console.error("Agent session error:", err)
          )
        );
        return new Response("OK", { status: 200 });
      }

      if (eventType === "Issue") {
        ctx.waitUntil(
          handleIssueUpdate(payload, env, ctx).catch((err) =>
            console.error("Issue update error:", err)
          )
        );
        return new Response("OK", { status: 200 });
      }

      // Unknown event type, just acknowledge
      return new Response("OK", { status: 200 });
    }

    // Health check
    if (url.pathname === "/") {
      return new Response("Linear Time Tracker Agent is running", {
        status: 200,
      });
    }

    return new Response("Not Found", { status: 404 });
  },
};
