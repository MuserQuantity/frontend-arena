# Frontend Arena Data Management Info

This file documents useful project information discovered during the data management and card upload tasks.

## ⚠️ Upload Collision Gotcha (index-based storage)

The server stores generation files by the task's **current index**: `sites/{NN}/{model_id}.html`
(`NN` = zero-padded index). But deleting tasks **resequences indexes without moving files**, so a
task's stored directory can go stale (e.g. a task at index 4 whose files still live in `sites/08/`).
Any later upload for a *different* task that now occupies index 8 will **silently overwrite** the
stale files (this destroyed 4 cards on 2026-07-06; they had to be regenerated/restored).

Rules before ANY `/upload`:
1. `GET /tasks` and `GET /tasks/{id}/generations` — verify for every task that
   `preview_url` dir == current `index`. If any mismatch exists, migrate first.
2. Migration = re-upload each generation's current files via the API (download from `preview_url`,
   POST to the same task) **in ascending target-index order**; the server re-homes files to the
   current index dir and updates URLs.
3. As of 2026-09-24 both local and prod are fully aligned (dir == index for all 5 tasks).
   Keep it that way: avoid deleting tasks; if a deletion is necessary, re-run the alignment
   check afterwards before any new upload.

2026-09-24: deleted old #02/06/08/09/10 (Room generator, Hokusai wave, Cappadocia balloons,
Forbidden City snow, Harbin ice city) on local (8 cards) and prod (29 cards). Then re-homed the 4
shifted tasks by re-uploading their files (local 26 files, prod 61 files, one file per request
because the largest prod card is ~1.1 MB total) and hash-checked every file against the backup.
Remaining tasks: 01 lava lamp · 02 Win98 Paint · 03 MacBook Air · 04 döner kebab · 05 Van Gogh.
- Backups taken before the deletion cover all 10 tasks (prompts, generation rows with sha256,
  html/thumbs): `tmp/{local,prod}-backup-2026-09-24/`. Tool:
  `python3 tmp/arena_prune_tasks.py <backup|delete|migrate|verify|orphans> <local|prod>`. The
  delete list is hardcoded. `migrate` works for any deletion but assumes indexes only move down
  (ascending order). If a target file is still referenced it aborts instead of overwriting it.
- To restore a task, append it (`POST /tasks` with summary/prompt from `meta.json` and no
  `index`, so no other task shifts), then `/upload` its files.
- Old copies were left at the previous paths. Nothing references them, and future uploads may
  overwrite them without harm: local `sites|thumbs/04/{glm-5_2-max,gpt-5_5-xhigh,opus-4_8-max}`
  and `sites|thumbs/06/fable-5-max`; prod `sites|thumbs/06/*` (7 models),
  `thumbs-mobile/02/gpt-5_6-sol-max.png` and `thumbs-mobile/06/gpt-6-astra-max.png`.

## Deployment Environments & API Configuration

- **Local Docker Environment**:
  - URL: `http://localhost:3000/api/v1`
  - Auth: Uses the Bearer token defined as `API_KEY` in the `.env` file.
  - Port: Hosted on port `3000`.

- **Online Production Environment**:
  - URL: `https://frontend-arena.muserquantity.cn/api/v1`

## Runtime Data Policy

Models, tasks, prompts, uploaded HTML, and thumbnails are runtime data under `server/data/`.
They must not be added to Git or mirrored into source-code seeds / `client/public/sites/`.
Back up and restore the complete data directory when moving environments.

## Deleting Models on Prod — What the API Does NOT Remove

`DELETE /models/{id}` removes the model, its DB generation rows and the files those rows reference.
Two kinds of residue stay reachable by direct URL on prod (nothing links to them; harmless but
confusing when verifying with `curl`):
- The prod image (built 2026-07-09, before `client/public/sites` was added to `.dockerignore` on
  07-17) has ~3 KB **placeholder pages** baked in at `client/public/sites/NN/{model}.html`. After the
  data-dir copy is deleted, `express.static` falls through to them, so `/sites/NN/{model}.html`
  still answers 200. A rebuild/redeploy with current source drops them.
- **Orphan files** not referenced by any DB row (leftovers of the 07-06 resequencing incident)
  are never touched by the API. Known on prod: `sites/05..08/{gpt-5_5-xhigh,opus-4_8-max}.html`
  (real card HTML, Jul 3–6 mtimes). Need a shell on the prod host to remove.
- `/thumbs/...` for deleted cards returns 200 too — that is just the SPA fallback (`index.html`,
  1415 B, `text/html`), not a surviving file. Check `content-type`/`content-length`, not status.

2026-09-02: deleted `gpt-5_5-xhigh`, `glm-5_2-max`, `opus-4_8-max` (20 cards) from prod.
Full backup (html + thumbs + `meta.json` with model/generation rows) in
`tmp/prod-backup-2026-09-02/`; restore = `POST /models` from `meta.json`, then `/upload` each file.

2026-10-22: deleted `grok-4_5-high` (5 cards, tasks 00–04) from prod. No backup, at the user's request.

## MODELS Page: Release Dates & Archived Models

- Header nav: `OVERVIEW` (`/`, `pages/Home.tsx`) and `MODELS` (`/models`, `pages/Models.tsx`).
  Both share `hooks/useArenaData.ts` (module-level cache, no refetch when switching pages).
- `/models` is sorted by `release_date` desc (official GA date, `YYYY-MM-DD`), falling back to
  the `created_at` date. Set it with `PATCH /models/{id} {"release_date":"..."}` when adding a model.
- `DELETE /models/{id}` now archives the model info into `db.archived_models` (`GET /models/archived`),
  so it stays on `/models` as an "已下线" card. Use `DELETE /models/archived/{id}` to drop it from the
  page too. Models deleted before 2026-10-22 were not back-filled, at the user's request.
- Fixed 2026-10-22: `PATCH /models/{id}` used to reset omitted `icon_url`/`is_mono` to their
  defaults (zod `.default()` survived `.partial()`). Never PATCH a server running code older than
  this fix with a partial body.
- Release dates set on prod 2026-10-22 (GA dates from vendor docs): fable-5 06-09, gpt-5.6-sol
  07-09, kimi-k3 07-17, opus-5 07-24, fable-5.1 09-01, gpt-6-astra 09-04 (limited preview 09-03),
  grok-4.7 09-21, opus-5.5 09-22, gemini-4-argon 10-13 (trusted-tester preview 09-30).

## Deploying to Prod

Host `muser@81.68.207.71`, repo `/home/muser/projects/frontend-arena` (Docker Compose behind
Traefik; its `docker-compose.yml` has local Traefik edits that must stay uncommitted there).
Back up `server/data/db.json` first, then:
```bash
git pull --ff-only
docker compose build --build-arg NPM_REGISTRY=https://registry.npmmirror.com  # npmjs times out there
docker compose up -d
```

## Arena Platform on Railway (`platform/`)

`platform/` is the multi-user Next.js app from the v0 chat "融合多用户竞技场平台" (`sT1qJUkcXYc`)
with email-code sign-in (Resend), optional Google, and no passwords.
See `platform/README.md`. It is separate from the Vite app above and its runtime data lives in
Railway Postgres.
- Railway project `arena` (`e008a220-ffec-49fe-ac3d-43f051ab7fb6`), environment `production`,
  services `web` and `Postgres`. Domains: `web-production-c4f1d2b9.up.railway.app` and
  `frontend-arena.org` (apex CNAME → `c8ei8ktl.up.railway.app`; DNS on Cloudflare, records
  DNS-only so Railway sees real client IPs). `www.frontend-arena.org` (CNAME →
  `k2101ro7.up.railway.app`) gets a 308 to the apex from `platform/next.config.mjs`.
  Resend sends from `mail.frontend-arena.org`.
- `RAILWAY_API_TOKEN` in `.env` is a workspace token: the GraphQL API works, but CLI commands
  that read the account (`whoami`, `link`, `list`) fail. To upload code, create a project token
  (`projectTokenCreate`), run `RAILWAY_TOKEN=<it> railway up . --path-as-root --project <id>
  --environment production --service web` from `platform/`, then delete the token.
- Railway stops reading `railway.toml` on 2027-01-01, so the health check (`/healthz`) is set on
  the service, and the Dockerfile is auto-detected.
- Postgres has no public address. For direct access, create a TCP proxy (`tcpProxyCreate`,
  port 5432) and build the URL from the Postgres service's `PG*` variables, then delete it.
- Model icons: `models.icon` names a file in `platform/public/model-icons/`. `COLOR_ICONS` in
  `lib/constants.ts` (claude, gemini) render in color like the old `is_mono: false`; the rest
  are masks that follow the text color. `grok.svg`/`kimi.svg` are the lobehub icons prod used.
- A result with `durationSec = 0` has no recorded run time and shows "—".
- Prompts no longer carry execution time limits; `durationSec` is kept only as the result's recorded run time.
- AI review calls OpenRouter (`@openrouter/ai-sdk-provider`, `OPENROUTER_API_KEY`); the judge
  model is an OpenRouter id saved in the `settings` row `harness` (admin → AI 审核设置), default
  `deepseek/deepseek-v4.1-flash-1214` (cheapest that judged correctly in the 2026-12-21 test of
  11 models). The seed only writes that row into an empty DB, so changing the
  default in code does not change prod. Without the key, every review falls back to humans.
  The judge also sees the result's thumbnail (so it needs image input). A mismatch or doubt goes to
  a human. It compares the image with the code without running it: on 2026-12-22 it caught 6/6
  screenshots of other prompts, but 0/6 of the same prompt by another model.
- Sign-in codes are guarded by Cloudflare Turnstile once `TURNSTILE_SITE_KEY` and
  `TURNSTILE_SECRET_KEY` are set on the `web` service; without them codes are sent unchecked.
  Cloudflare's published test keys work for local checks.
- `createReview` enforces the per-user review limits (`MAX_OPEN_REVIEWS`, `MAX_DAILY_REVIEWS` in
  `lib/constants.ts`; admins exempt). Call it in the transaction that changes the target.
- `/api` and `/api.md` (for AI agents) are both built from `lib/api-docs.ts`; edit fields there.
- Model names carry no effort suffix. Each result records its own `effort` (`EFFORTS` in
  `lib/constants.ts`), harness (`agent`) and `provider`, which the submitter fills in. Results
  are submitted from one "提交结果" dialog (home page and `/me`) with searchable prompt and model
  pickers. The grid has no submit cells.

2026-12-21: imported the old site's 5 tasks and 50 results (10 models) into prod Postgres as
`system` prompts/results (categories chosen by hand, 60-minute limits, no run times, HTML
hash-checked) and removed v0's 3 demo prompts and 5 demo models. Pre-import backup:
`tmp/platform-backup-2026-12-21/db.json`. Thumbnails were not imported (no column for them).

2026-12-21: split the effort suffix off the 10 prod model ids (`fable-5-max` → `fable-5`,
`gpt-5_6-sol-max` → `gpt-5-6-sol`, `grok-4_7-xhigh` → `grok-4-7`, ...) and wrote it to
`results.effort`. The imported results have no harness/provider. Pre-migration backup and the
migration script: `tmp/platform-backup-2026-12-21-effort/`.

## Task Deletion Script

`scripts/delete-tasks.sh` deletes tasks (cascades to experience cards; remaining
tasks are auto-resequenced by the server). Keys are read from `.env`
(`API_KEY` for local, `PROD_API_KEY` for prod). Interactive confirmation required.
It does **not** realign files. After running it, do the migration from the Upload Collision
Gotcha section before any upload.

```bash
scripts/delete-tasks.sh local task_02 task_04   # local Docker (localhost:3000)
scripts/delete-tasks.sh prod  task_02 task_04   # production
```

## Thumbnail Generation with Headless Chrome

For high-quality card previews, the 16:10 thumbnails can be generated and resized on macOS as follows:

```bash
# Generate 1280x800 screenshot of the HTML file
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,800 \
  --virtual-time-budget=6000 --screenshot=shot.png "file:///absolute/path/to/page.html"

# Resize the screenshot to 16:10 (640x400)
sips -z 400 640 shot.png --out shot_resized.png
```

## Batch Uploading Script

To upload HTML and thumbnail generations for a specific model (e.g. `gemini-3_5-flash-high`) across all tasks, a Python script can automate headless Chrome screenshots, resizing, and multipart POST uploads:

```python
import os
import subprocess
import requests

CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

def generate_screenshot(index: int, html_path: str):
    nn = f"{index:02d}"
    shot_png = f"temp_shot_{nn}.png"
    resized_png = f"temp_shot_resized_{nn}.png"
    
    # Take headless chrome screenshot
    abs_html_path = os.path.abspath(html_path)
    cmd_chrome = [
        CHROME_PATH,
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--window-size=1280,800",
        "--virtual-time-budget=6000",
        f"--screenshot={shot_png}",
        f"file://{abs_html_path}"
    ]
    subprocess.run(cmd_chrome, capture_output=True)
    
    # Resize using sips
    cmd_sips = ["sips", "-z", "400", "640", shot_png, "--out", resized_png]
    subprocess.run(cmd_sips, capture_output=True)
    
    return shot_png, resized_png

def upload_to_env(base_url: str, api_key: str, index: int, html_path: str, thumb_path: str):
    nn = f"{index:02d}"
    task_id = f"task_{nn}"
    model_id = "gemini-3_5-flash-high"
    
    url = f"{base_url}/tasks/{task_id}/generations/{model_id}/upload"
    headers = {"Authorization": f"Bearer {api_key}"}
    
    with open(html_path, 'rb') as f_html, open(thumb_path, 'rb') as f_thumb:
        files = {
            "html": ("gemini-3_5-flash-high.html", f_html, "text/html"),
            "thumb": ("gemini-3_5-flash-high.png", f_thumb, "image/png")
        }
        response = requests.post(url, headers=headers, files=files)
    return response.status_code in (200, 201)
```

## Cursor Cloud specific instructions

Single product (React 19 + Vite frontend + Express API, pnpm, Node 22). No external
database — runtime data is JSON-file storage under `server/data/` (auto-created empty
on first run). The update script already runs `pnpm install`.

Dev services (run each in its own tmux session; start `dev:server` before `dev`):
- `pnpm dev:server` — API + static assets on `http://localhost:3001` (`PORT=3001`, tsx watch)
- `pnpm dev` — Vite frontend on `http://localhost:3000` (reads runtime data from the API)

The frontend requires the API to be running; a fresh DB is empty, so the homepage shows
no cards until you seed models/tasks/generations via the API (see `API.md`).

- Type check / lint gate: `pnpm check` (tsc). `pnpm format` runs Prettier with `--write`
  (many files have pre-existing style warnings, so `prettier --check` is noisy — not a gate).
- No automated test suite exists (vitest is a dependency but there are no test files and no
  `test` script).
- CI (`.github/workflows/ci.yml`, pushes to `main` and PRs) runs `pnpm check` + `pnpm build`
  for the root app and `tsc --noEmit` + `pnpm build` in `platform/` (its Next build skips
  type errors, so `tsc` is the platform's type gate).
- `.env` is gitignored and optional: without it the server prints a NEW temporary `API_KEY`
  each run (reads are public; only writes need the key). For a stable write key, copy
  `.env.example` to `.env` and set `API_KEY` (e.g. `openssl rand -hex 32`).
- Do not run the local `pnpm dev:server` and the Docker container at the same time — they
  share `./server/data` and will double-write.
