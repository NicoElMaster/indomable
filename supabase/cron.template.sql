-- =====================================================================
-- Indomable · Paso 2: reloj de recordatorios (cada hora en punto)
-- Pega esto en Supabase → SQL Editor → Run
-- =====================================================================
select cron.unschedule('indomable-reminders')
where exists (select 1 from cron.job where jobname = 'indomable-reminders');

select cron.schedule(
  'indomable-reminders',
  '0 * * * *',
  $$
  select net.http_post(
    url := 'https://__PROJECT_REF__.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', '__CRON_SECRET__'),
    body := '{}'::jsonb
  );
  $$
);
