-- ============================================================================
-- BNUS Notifications — Always show full notification details on lock screen
-- ============================================================================

alter table public.notification_preferences
  alter column hide_lockscreen_details set default false;

update public.notification_preferences
  set hide_lockscreen_details = false
  where hide_lockscreen_details = true;
