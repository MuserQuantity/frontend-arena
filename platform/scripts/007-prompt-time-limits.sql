-- Startup replays all migrations. Only upgrade the old settings once, even if
-- an admin later chooses the original 10/60 minute pair again.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = current_schema() and table_name = 'prompts'
      and column_name = 'timeLimitSec' and column_default = '600'
  ) then
    alter table prompts alter column "timeLimitSec" set default 3600;

    update settings
    set value = value || '{"defaultTimeLimitSec": 3600, "maxTimeLimitSec": 5400}'::jsonb,
        "updatedAt" = now()
    where key = 'harness'
      and value @> '{"defaultTimeLimitSec": 600, "maxTimeLimitSec": 3600}'::jsonb;
  end if;
end $$;
