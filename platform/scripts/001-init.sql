-- Better Auth core tables (camelCase columns are Better Auth defaults)
create table if not exists "user" (
  id text primary key,
  name text not null,
  email text not null unique,
  "emailVerified" boolean not null default false,
  image text,
  role text not null default 'user',
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);

create table if not exists session (
  id text primary key,
  "expiresAt" timestamp not null,
  token text not null unique,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null references "user"(id) on delete cascade
);

create table if not exists account (
  id text primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references "user"(id) on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamp,
  "refreshTokenExpiresAt" timestamp,
  scope text,
  password text,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);

create table if not exists verification (
  id text primary key,
  identifier text not null,
  value text not null,
  "expiresAt" timestamp not null,
  "createdAt" timestamp default now(),
  "updatedAt" timestamp default now()
);

-- Platform-provided models
create table if not exists models (
  id text primary key,
  name text not null,
  vendor text not null default '',
  icon text not null default '',
  color text not null default '#71717a',
  "releaseDate" text not null default '',
  description text not null default '',
  status text not null default 'active',
  "sortOrder" integer not null default 0,
  "createdAt" timestamp not null default now()
);

create table if not exists model_requests (
  id serial primary key,
  "userId" text not null,
  name text not null,
  vendor text not null default '',
  url text not null default '',
  note text not null default '',
  status text not null default 'pending',
  "modelId" text,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);

-- Prompts: personal by default; platformStatus tracks the request to list it on the platform
create table if not exists prompts (
  id serial primary key,
  "ownerId" text not null,
  title text not null,
  summary text not null default '',
  body text not null,
  category text not null default '官网与落地页',
  "timeLimitSec" integer not null default 3600,
  "platformStatus" text not null default 'none',
  "sortOrder" integer not null default 0,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);
create index if not exists prompts_owner_idx on prompts ("ownerId");
create index if not exists prompts_platform_idx on prompts ("platformStatus", "sortOrder");

-- Generated results for a (prompt, model) pair
create table if not exists results (
  id serial primary key,
  "userId" text not null,
  "promptId" integer not null,
  "modelId" text not null,
  html text not null,
  "durationSec" integer not null,
  agent text not null default '',
  notes text not null default '',
  "platformStatus" text not null default 'none',
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);
create index if not exists results_prompt_model_idx on results ("promptId", "modelId");
create index if not exists results_user_idx on results ("userId");
create index if not exists results_platform_idx on results ("platformStatus");

-- Review queue shared by prompt / result / model submissions
create table if not exists reviews (
  id serial primary key,
  kind text not null,
  "targetId" integer not null,
  "userId" text not null,
  status text not null default 'queued',
  "aiVerdict" text,
  "aiConfidence" real,
  "aiSummary" text not null default '',
  "aiChecks" jsonb not null default '[]'::jsonb,
  "aiModel" text not null default '',
  "aiError" text not null default '',
  "decidedBy" text,
  "reviewNote" text not null default '',
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "decidedAt" timestamp
);
create index if not exists reviews_status_idx on reviews (status, "createdAt");
create index if not exists reviews_target_idx on reviews (kind, "targetId");
create index if not exists reviews_user_idx on reviews ("userId");

create table if not exists review_events (
  id serial primary key,
  "reviewId" integer not null,
  actor text not null,
  action text not null,
  note text not null default '',
  "createdAt" timestamp not null default now()
);
create index if not exists review_events_review_idx on review_events ("reviewId", "createdAt");

create table if not exists settings (
  key text primary key,
  value jsonb not null,
  "updatedAt" timestamp not null default now()
);
