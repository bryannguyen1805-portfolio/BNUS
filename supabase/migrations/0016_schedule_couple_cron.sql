-- Migration 0016: Schedule 5-minute background cron via pg_cron + pg_net
-- Ensures 09:00, 17:00, +5m Locket, and 20:30 Daily Question push notifications fire even when both partners have closed the app.

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.schedule(
  'bnus-couple-notifications-5m',
  '*/5 * * * *',
  $$
  SELECT net.http_get(
    url := 'https://bnus.bryanportfolio.io.vn/api/notifications/couple-cron'
  );
  $$
);
