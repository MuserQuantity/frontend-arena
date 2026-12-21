-- Run details reported with each result: reasoning effort and the provider
-- that served the model. The harness lives in "agent".
alter table results add column if not exists effort text not null default '';
alter table results add column if not exists provider text not null default '';
