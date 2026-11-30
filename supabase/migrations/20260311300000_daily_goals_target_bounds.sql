-- Align DB bounds and defaults with app sliders (for DBs created before bound update).
alter table public.daily_goals_preferences
  alter column words_target set default 500,
  alter column lines_target set default 50,
  alter column time_target_minutes set default 20;

alter table public.daily_goals_preferences
  drop constraint if exists daily_goals_preferences_words_target_check;

alter table public.daily_goals_preferences
  add constraint daily_goals_preferences_words_target_check
  check (words_target >= 50 and words_target <= 3000);

alter table public.daily_goals_preferences
  drop constraint if exists daily_goals_preferences_lines_target_check;

alter table public.daily_goals_preferences
  add constraint daily_goals_preferences_lines_target_check
  check (lines_target >= 5 and lines_target <= 300);

update public.daily_goals_preferences
set
  words_target = least(greatest(words_target, 50), 3000),
  lines_target = least(greatest(lines_target, 5), 300)
where words_target < 50
   or words_target > 3000
   or lines_target < 5
   or lines_target > 300;