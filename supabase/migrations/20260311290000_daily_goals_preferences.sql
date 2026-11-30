create table public.daily_goals_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  words_enabled boolean not null default false,
  words_target integer not null default 500 check (words_target >= 50 and words_target <= 3000),
  lines_enabled boolean not null default false,
  lines_target integer not null default 50 check (lines_target >= 5 and lines_target <= 300),
  time_enabled boolean not null default false,
  time_target_minutes integer not null default 20
    check (time_target_minutes >= 1 and time_target_minutes <= 480),
  eye_break_enabled boolean not null default false,
  eye_break_minutes integer not null default 20
    check (eye_break_minutes >= 5 and eye_break_minutes <= 120),
  updated_at timestamptz not null default now()
);

grant select, insert, update on table public.daily_goals_preferences to authenticated;

alter table public.daily_goals_preferences enable row level security;

create policy "Users can read own daily goals preferences"
  on public.daily_goals_preferences
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own daily goals preferences"
  on public.daily_goals_preferences
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own daily goals preferences"
  on public.daily_goals_preferences
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.set_daily_goals_preferences_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger daily_goals_preferences_set_updated_at
  before update on public.daily_goals_preferences
  for each row
  execute function public.set_daily_goals_preferences_updated_at();