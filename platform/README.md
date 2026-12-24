# Arena platform

Multi-user Arena: platform and personal prompts, per-model results with run
times, model requests, and an admin review queue with rule checks plus optional
AI review. Next.js 16, Better Auth, PostgreSQL (Drizzle). Built from the v0
chat that merged frontend-arena with miniature-scene-arena. Live at
https://frontend-arena.org.

## Quick Check

`/check` needs no sign-in or model API key. In 极速测试 and 深度测试, copy the 5-
or 10-question prompt into a fresh conversation and paste the JSON reply back
for local grading. In 偷懒检测, send 6 short questions in 6 fresh conversations
and paste each whole reply back.
The `paper` query parameter encodes the mode, generator version and seed, so
sharing the URL reproduces the questions without including answers or scores.

Only the last 30 scores, paper IDs, timestamps and optional configuration labels
are stored in the browser. Ungraded replies stay in the tab's session storage, so
a phone that reloads the page does not lose them. A named model is compared with
up to five previous runs of the same mode, version, model, effort, provider and
tool. This is a personal check, not an identity test or a calibrated benchmark.

Low-effort models spread their thinking over the whole prompt, so a paper only
separates models while it stays heavy. Version 1 had shorter questions and gave
almost every thinking model 8–10 of 10, even at low effort. Version 2 was tried
through OpenRouter on 2026-12-24 with one to three deep papers per setup:

| Model | Low effort | High effort |
| --- | --- | --- |
| GPT-6 Luna | 0 | – |
| GLM-5.4 | 1 | – |
| Claude Haiku 5.5 | 1–2 | – |
| GPT-6.1 Terra | 1–2 | 9 |
| Kimi K3.1 Pro | 3 | – |
| GPT-6.2 Sol | 3–8 | 9–10 |
| Gemini 4 Hydrogen | 8 | – |
| Claude Sonnet 5.6 | 9 | 10 |
| Claude Opus 5.6 | 10 | – |

Sonnet 5.6 and Opus 5.6 already reach 9–10 at low effort, so a drop in effort
barely shows on them. Longer questions did not change that, so use 偷懒检测 for
them. After changing any questions, try them on real models again.

### 偷懒检测

Recent Claude models seem to decide for each message whether to think. Below high
effort they often skip it when a question looks trivial. They then get the number
wrong, or write the working into the reply although the question asks for the
number only. Either one is a miss. Two things hide the effect because they make
the model think again: several questions in one message, and asking for no
working.

Whole papers were run through OpenRouter on 2026-12-24. The agent-like setup adds
a coding agent's system prompt and tools. Scores are out of 6:

| Model | Setup | Papers per effort | Low | Medium | High |
| --- | --- | --- | --- | --- | --- |
| Claude Opus 5.6 | Plain | 12 | 0–1 | 0–2 | 6 |
| Claude Opus 5.6 | Agent-like | 8 | 0–5 | 2–5 | 6 |
| Claude Sonnet 5.6 | Plain | 12 | 0–3 | 2–5 | 6 |
| Claude Sonnet 5.6 | Agent-like | 8 | 0–2 | 0–2 | 5–6 |
| Claude Sonnet 5.5 | Plain | 4–7 | 0–1 | 0–1 | 6 |

Calls without an effort behave like medium, the default for the 5.6 models. Of 59
papers at high or above, 58 scored 6 and one scored 5. Of 97 papers below high,
none scored 6 and five scored 5. So the report reads 6 as no sign of skipped
thinking, 5 as unclear, and 4 or less as below high.

The score says nothing about other models. GPT-6.2 Sol, GPT-6.1 Terra, GPT-6
Luna, Gemini 4 Hydrogen, Kimi K3.1 Pro, Grok 4.7, DeepSeek V4.1 Flash and Claude
Opus 5.5 scored 6 even at low effort. GLM-5.4 scored 2–4 at high, because it shows
its working anyway. Web chats were not tried.

Run `node --test lib/quick-check/check.test.mjs` with Node 24+ to check the
versioned answer keys, grading and comparison rules.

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

Share `/r/<publicId>` using the result's full UUID. The preview, sandboxed HTML
and thumbnails use the same stable identifier. Numeric URLs return 404 without
redirecting. The number in the homepage directory is a position, not a record ID.

Both the prompt and result must be approved for anonymous access. Otherwise
only the result submitter and admins can open the result. Knowing a UUID is not
authorization, and public links on the board can still be collected.

Unlisting a prompt hides its results without deleting them. In Admin →
平台提示词 → 已下架, admins can inspect and restore it with its approved results.
This includes older `system` imports marked `none`, which have no personal
workspace. User-owned prompts also stay in the owner's workspace. Editing or
resubmitting one removes it from the admin recovery list.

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
Use the prompt's `publicId` as `PROMPT_ID` and the model's `id` as `MODEL_ID`.
`GET /prompts?publicId=<uuid>` fetches just one prompt and returns an empty
array if it is missing or inaccessible. Existing scripts can still submit a
numeric prompt `id` with their API key.

POST a multipart form with Content-Length (5 MiB total). Supply `file` or
`html` (2 MiB), a positive run time in minutes and seconds, `agent`,
`provider`, and `effort` (default, none, minimal, low, medium, high, xhigh,
max). Optional: `notes`, `thumbnail` (PNG/JPEG/WebP up to 2 MiB), and
`submitToPlatform=true` to request review for a listed prompt. Returns
201 with `{ok:true,id,publicId,status,previewUrl}` (`none` for personal, `pending` for review), or
429 without saving anything when the review limit is reached.

Every successful submission includes the absolute `previewUrl`, even for a
personal result. The "return preview link and QR code" option asks the agent to
return the URL unchanged and generate a QR code locally from that URL alone.
It does not request publication. Until both the prompt and result are listed,
sign in as the submitter or an admin. Never append an API key.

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
`010-public-ids.sql` backfills missing prompt and result UUIDs without changing
existing IDs. Other deployment methods must run migrations before serving traffic.
Health check: `/healthz`. Set the variables from `.env.example`, with
`DATABASE_URL=${{Postgres.DATABASE_URL}}`. Keep one replica: the sign-in resend
cooldown and the per-IP read limits in `proxy.ts` live in process memory.
The trusted proxy must overwrite `X-Real-IP`; requests without a valid address
share one fallback bucket per resource type. On 429, respect `Retry-After` when set.

Deploy from this directory with `railway up --service web`.
