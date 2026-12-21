-- Better Auth rate limits (stored in the database so they survive restarts)
create table if not exists "rateLimit" (
  id text primary key,
  key text not null unique,
  count integer not null,
  "lastRequest" bigint not null
);
