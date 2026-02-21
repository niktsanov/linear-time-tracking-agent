# Linear Time-Tracking Agent

A Linear agent that tracks time spent on issues. Users can @mention the agent to manually start/stop timers, and the agent auto-tracks time based on issue status transitions (moved to "In Progress" starts a timer, moved to "Done" stops it). Time data is stored in PostgreSQL (Neon) and displayed in a Nuxt dashboard.

## Features

- **Manual time tracking** — @mention the agent in any Linear issue with `start`, `stop`, or `status`
- **Auto-tracking** — Automatically starts/stops timers when issues move between workflow states
- **Dashboard** — Nuxt 3 web app with overview, per-user, and per-issue time breakdowns
- **No LLM required** — Simple regex command parsing, no AI API keys needed

## Architecture

```
linear-time-tracking-agent/
├── packages/
│   ├── db/          # Shared Drizzle ORM schema + queries (Neon Postgres)
│   ├── agent/       # Cloudflare Worker (OAuth, webhooks, time tracking)
│   └── dashboard/   # Nuxt 3 app (shadcn-vue + Chart.js)
```

- **db** — Schema definitions (workspaces, time_entries, active_timers), Neon client factory, and query helpers shared by agent and dashboard
- **agent** — Cloudflare Worker handling Linear OAuth, webhook signature verification, @mention commands, and automatic status-change tracking
- **dashboard** — Nuxt 3 server-rendered app with overview stats, per-user/per-issue detail pages, and daily time charts

## Prerequisites

- Node.js 20+
- A [Neon](https://neon.tech) account (free tier) for Postgres
- A [Cloudflare](https://cloudflare.com) account (for Workers deployment)
- Linear workspace admin access
- `cloudflared` CLI (for local webhook testing)

## Linear App Setup

1. Go to [Linear Settings > API > Applications](https://linear.app/settings/api/applications)
2. Create a new application:
   - **Name**: Time Tracker (or your choice)
   - **Redirect URI**: `{WORKER_URL}/oauth/callback`
   - **Scopes**: `read`, `write`, `app:assignable`, `app:mentionable`
   - **Enable Agent Session Events**: Yes
   - **Webhook URL**: `{WORKER_URL}/webhook`
3. Note the **Client ID**, **Client Secret**, and **Webhook signing secret**

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Neon Postgres connection string |
| `LINEAR_CLIENT_ID` | Linear OAuth app client ID |
| `LINEAR_CLIENT_SECRET` | Linear OAuth app client secret |
| `LINEAR_WEBHOOK_SECRET` | Linear webhook signing secret |
| `WORKER_URL` | Public URL of the agent worker |

## Local Development

### Database Abstraction

The project is designed to be database-agnostic across PostgreSQL providers. It automatically switches between connection methods based on your `DATABASE_URL`:

- **Neon (HTTP)**: Used if the URL contains `neon.tech` or `http`. Uses `@neondatabase/serverless` for optimal performance in serverless environments.
- **Standard Postgres (TCP)**: Used for DigitalOcean, local Docker, or any other managed Postgres. Uses the `postgres.js` driver.

To switch providers, simply update your `DATABASE_URL` environment variable.

### Option A: Local Postgres via Docker (recommended for local)

```bash
# 1. Install all dependencies
npm install

# 2. Copy env file and switch to local DB
cp .env.example .env
# Ensure DATABASE_URL in .env is set to:
#   postgresql://postgres:password@localhost:5432/time_tracker

# 3. Start Postgres in Docker
npm run docker:db:up
# (optional) Tail DB logs
npm run docker:db:logs

# 4. Run database migrations against local DB
npm run db:migrate

# 5. Start the agent worker (port 8787)
npm run dev:agent

# 6. In a separate terminal, expose local worker for Linear webhooks
cloudflared tunnel --url http://localhost:8787

# 7. Copy the tunnel URL and update:
#    - Webhook URL in Linear app settings
#    - WORKER_URL in packages/agent/.dev.vars

# 8. Start the dashboard (port 3000)
npm run dev:dashboard
```

Stop and remove the DB when you're done:

```bash
npm run docker:db:down
```

### Option B: Neon (cloud Postgres)

Use a Neon connection string in `.env`:

```ini
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/dbname?sslmode=require
```

Then run migrations and start the apps as usual.

## Deployment

### Agent (Cloudflare Workers)

```bash
# Set secrets
npx wrangler secret put DATABASE_URL -c packages/agent/wrangler.jsonc
npx wrangler secret put LINEAR_CLIENT_ID -c packages/agent/wrangler.jsonc
npx wrangler secret put LINEAR_CLIENT_SECRET -c packages/agent/wrangler.jsonc
npx wrangler secret put LINEAR_WEBHOOK_SECRET -c packages/agent/wrangler.jsonc
npx wrangler secret put WORKER_URL -c packages/agent/wrangler.jsonc

# Deploy
npm run deploy -w @linear-time-tracker/agent
```

### Dashboard

Deploy to Vercel, Netlify, or Cloudflare Pages. Set `DATABASE_URL` as an environment variable.

## Usage

### Manual Commands

@mention the agent in any Linear issue:

- **start** — Start a timer for the current issue
- **stop** — Stop the running timer
- **status** — Check your active timers

### Auto-Tracking

When an issue's status changes:
- Moved to **In Progress** (workflow state type: `started`) → timer starts automatically
- Moved to **Done** or **Canceled** (type: `completed`/`canceled`) → timer stops automatically

Auto-tracking uses `WorkflowState.type` (not name), so it works with custom workflow states.

## Useful Commands

```bash
npm run dev:agent       # Start agent worker locally
npm run dev:dashboard   # Start Nuxt dashboard locally
npm run db:generate     # Generate Drizzle migration files
npm run db:migrate      # Apply migrations to Neon
npm run db:studio       # Open Drizzle Studio (visual DB browser)
```

## Database

The schema has three tables:

- **workspaces** — Linear org OAuth tokens
- **time_entries** — All time records with start/end times and computed duration
- **active_timers** — Currently running timers (fast O(1) lookup)

To browse the database visually:

```bash
npm run db:studio
```
