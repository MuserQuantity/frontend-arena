# Arena platform

Multi-user Arena: platform and personal prompts, per-model results with run
times, model requests, and an admin review queue with rule checks plus optional
AI review. Next.js 16, Better Auth, PostgreSQL (Drizzle). Built from the v0
chat that merged frontend-arena with miniature-scene-arena. Live at
https://frontend-arena.org.

## Sign-in

Email codes sent through Resend (6 digits, valid 5 minutes, 3 attempts, 60 s
resend cooldown per address, 20 sends per IP until an hour passes without one)
and optional Google. Cloudflare Turnstile checks the visitor before each send
when `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are set; it stays invisible
unless it wants the visitor to act.
The first sign-in creates the account. Emails listed in `ADMIN_EMAILS` become
admins when their account is created; admins can promote others under
Admin → 用户与管理员. Only the auth endpoints the site uses are routed.

## Review limits

`createReview` allows each user 10 open reviews and 30 submissions per 24 hours
across prompts, results and model requests, on the site and through the API.
Withdrawn and rejected submissions count towards the 30. Admins are exempt.
The numbers are in `lib/constants.ts`.

## Sharing

Anyone can browse listed results without signing in. Each has a page at `/r/<id>`
with a link preview, and the full-screen preview puts that address in the address
bar. Unlisted results open only for their submitter and admins; others get a 404.

## Personal API

The [public API reference](https://frontend-arena.org/api) covers authentication,
request fields, copyable cURL and Python examples, responses and error codes.
[`/api.md`](https://frontend-arena.org/api.md) is the same reference as Markdown for
AI agents. Both are built from `lib/api-docs.ts`.

Generate a key in `/me?tab=api` after signing in. Keys are stored alongside
their SHA-256 digest and last eight characters in AES-256-GCM encrypted form,
masked by default in the UI so the owner can copy, reveal, rotate or revoke
them anytime. Rotation replaces the account's only key atomically. Rotation and
revocation require the web session, not a Bearer token. Keys never confer admin
access.

Use HTTPS and `Authorization: Bearer $ARENA_API_KEY`. Missing or invalid
keys return 401; cookies do not authenticate these endpoints.

```sh
api=https://frontend-arena.org/api/v1
auth="Authorization: Bearer $ARENA_API_KEY"
curl -H "$auth" "$api/models"
curl -H "$auth" "$api/prompts"
curl -H "$auth" "$api/results" \
  -F "promptId=$PROMPT_ID" -F "modelId=$MODEL_ID" \
  -F agent="Codex CLI" -F provider=OpenRouter -F effort=high \
  -F minutes=2 -F seconds=30 -F file=@result.html
```

The GET endpoints return `{data: [...]}`: active models (newest release
first) and listed or personally owned prompts including `body` and `listed`.
POST a multipart form with Content-Length (5 MiB total). Supply `file` or
`html` (2 MiB), a positive run time in minutes and seconds, `agent`,
`provider`, and `effort` (default, none, minimal, low, medium, high, xhigh,
max). Optional: `notes`, `thumbnail` (PNG/JPEG/WebP up to 2 MiB), and
`submitToPlatform=true` to request review for a listed prompt. Returns
201 with `{ok:true,id,status}` (`none` for personal, `pending` for review), or
429 without saving anything when the review limit is reached.

## Local

Needs Node 24+, pnpm, and a PostgreSQL database.

```sh
pnpm install
DATABASE_URL=postgres://... node scripts/migrate.mjs
DATABASE_URL=postgres://... BETTER_AUTH_SECRET=$(openssl rand -hex 32) \
  ADMIN_EMAILS=you@example.com pnpm dev
```

Without Resend, `pnpm dev` prints sign-in codes to the server log.

## Railway

The service builds `Dockerfile` (Next.js standalone output) and runs
`scripts/migrate.mjs` before each start; the SQL files are idempotent.
Health check: `/healthz`. Set the variables from `.env.example`, with
`DATABASE_URL=${{Postgres.DATABASE_URL}}`. Keep one replica: the per-address
resend cooldown lives in process memory.

Deploy from this directory with `railway up --service web`.
