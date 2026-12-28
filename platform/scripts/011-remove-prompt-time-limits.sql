-- Prompts no longer carry a time limit. Results keep durationSec as
-- descriptive metadata, never as a pass/fail constraint.
alter table prompts drop column if exists "timeLimitSec";

update settings
set value = value - 'defaultTimeLimitSec' - 'maxTimeLimitSec',
    "updatedAt" = now()
where key = 'harness'
  and (value ? 'defaultTimeLimitSec' or value ? 'maxTimeLimitSec');
