alter table public.analytics_preferences
  add column if not exists daily_goal_overlay jsonb not null default '{"lines":false,"words":false,"practice_time":false}'::jsonb;