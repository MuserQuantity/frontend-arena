-- Keep serial keys for joins and review history. Adding the volatile default
-- separately avoids rewriting the table of HTML and image payloads.
alter table prompts add column if not exists "publicId" uuid;
alter table prompts alter column "publicId" set default gen_random_uuid();
update prompts set "publicId" = default where "publicId" is null;
alter table prompts alter column "publicId" set not null;
create unique index if not exists prompts_public_id_idx on prompts ("publicId");

alter table results add column if not exists "publicId" uuid;
alter table results alter column "publicId" set default gen_random_uuid();
update results set "publicId" = default where "publicId" is null;
alter table results alter column "publicId" set not null;
create unique index if not exists results_public_id_idx on results ("publicId");
