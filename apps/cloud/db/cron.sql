-- The clock.
--
-- `vercel.json` schedules `/api/cron/reminders` once a day, because that is all
-- the Hobby plan allows. A reminder service on a daily sweep is not a reminder
-- service: a date at 08:00 is delivered whenever the sweep next runs, which can
-- be twenty-four hours after the moment the person chose.
--
-- So the minute-by-minute clock lives where the data does, in Supabase, and this
-- file is the source of truth for it. Until this was committed, the schedule
-- existed only in a dashboard: a restored database, a new project or a second
-- environment had the daily fallback and nobody would have noticed for a week.
--
-- Run once, in the Supabase SQL editor, with the real secret pasted in place of
-- `<CRON_SECRET>` (the same value as the Vercel environment variable):
--
--   psql "$DATABASE_URL" -f db/cron.sql
--
-- Re-running is safe: it unschedules the job by name first.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('mtd-reminders')
 where exists (select 1 from cron.job where jobname = 'mtd-reminders');

select cron.schedule(
  'mtd-reminders',
  '* * * * *',
  $job$
  select net.http_post(
    url := 'https://api.mtd.name.ng/api/cron/reminders',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'authorization', 'Bearer <CRON_SECRET>'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $job$
);

-- The worker answers 200 with a report, or 403 without the secret. Both are
-- recorded in `net._http_response`, which is where a silent failure is found:
--
--   select status_code, content, created
--     from net._http_response order by created desc limit 10;
--
-- And the schedule itself, with its last runs:
--
--   select * from cron.job_run_details order by start_time desc limit 20;
--
-- If the response is 403, the secret here and the one in the Vercel project have
-- drifted. If there is no response at all, `pg_net` is not installed or the
-- database cannot reach the internet — both are visible in `cron.job_run_details`.
