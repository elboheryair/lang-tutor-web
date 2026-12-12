alter table public.profiles
  add column if not exists show_home_daily_goal_progress boolean not null default true;

comment on column public.profiles.show_home_daily_goal_progress is
  'When true, show daily goal progress bars on the home dashboard.';