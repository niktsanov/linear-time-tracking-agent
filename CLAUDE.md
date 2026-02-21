# CLAUDE.md

## Project Overview

Linear time-tracking agent — monorepo with three packages:
- `packages/db` — Drizzle ORM schema + queries (shared by agent and dashboard)
- `packages/agent` — Cloudflare Worker (Linear OAuth, webhook handling, time tracking)
- `packages/dashboard` — Nuxt 3 app (shadcn-vue + Chart.js)

## Key Commands

```bash
npm run dev:agent       # wrangler dev (port 8787)
npm run dev:dashboard   # nuxt dev (port 3000)
npm run db:generate     # drizzle-kit generate (after schema changes)
npm run db:migrate      # drizzle-kit migrate (apply to Neon)
npm run db:studio       # drizzle-kit studio
```

## Conventions

- **TypeScript** everywhere, strict mode
- **ESM** (`"type": "module"`) in all packages
- **Drizzle ORM** for database access — schema in `packages/db/src/schema.ts`, queries in `packages/db/src/queries.ts`
- **Neon serverless driver** (`@neondatabase/serverless`) — HTTP-based, no connection pooling needed
- **No LLM** — agent commands are regex-parsed (`start`/`stop`/`status`), no AI API dependency
- **WorkflowState.type** (not name) for auto-tracking — works with custom Linear workflows
- **shadcn-vue** components in `packages/dashboard/components/ui/`
- Environment variables: `DATABASE_URL`, `LINEAR_CLIENT_ID`, `LINEAR_CLIENT_SECRET`, `LINEAR_WEBHOOK_SECRET`, `WORKER_URL`
- Agent local dev secrets go in `packages/agent/.dev.vars`

## Architecture Notes

- `active_timers` table provides O(1) "is timer running?" lookups (avoids scanning `time_entries` for null `endedAt`)
- OAuth tokens stored in Postgres `workspaces` table (no KV dependency)
- Webhook handler uses `ctx.waitUntil()` for async processing, returns 200 immediately
- Agent session handler must emit a `thought` activity within 10 seconds (Linear requirement)
