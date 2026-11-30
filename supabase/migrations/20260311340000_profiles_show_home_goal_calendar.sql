alter table public.profiles
  add column if not exists show_home_goal_calendar boolean not null default true;

comment on column public.profiles.show_home_goal_calendar is
  'When true, show the daily goal calendar on the home dashboard.';