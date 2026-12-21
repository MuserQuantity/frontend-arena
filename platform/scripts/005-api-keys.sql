create table if not exists api_keys (
  "userId" text primary key references "user"(id) on delete cascade,
  "keyHash" text not null unique,
  suffix text not null,
  "createdAt" timestamptz not null default now()
);
