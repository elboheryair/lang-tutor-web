-- Preserve community word totals when locked sessions are deleted from user_documents.

create table public.community_locked_session_words (
  document_id uuid primary key,
  activity_date date not null,
  words_read bigint not null check (words_read >= 0),
  locked_at timestamptz not null default now()
);

create index community_locked_session_words_activity_date_idx
  on public.community_locked_session_words (activity_date);

alter table public.community_locked_session_words enable row level security;

create or replace function public.snapshot_community_locked_session_words()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_activity_date date;
  v_words bigint;
begin
  if new.session_locked is not true
    or coalesce(old.session_locked, false) is true
    or new.completion_report is null
  then
    return new;
  end if;

  v_activity_date := coalesce(
    nullif(trim(new.completion_report ->> 'analyticsCompletionDate'), '')::date,
    (new.updated_at at time zone 'utc')::date
  );

  v_words := greatest(
    0,
    round(
      coalesce((new.completion_report ->> 'totalWords')::numeric, 0)
      * least(100, greatest(0, new.last_position))::numeric
      / 100.0
    )
  )::bigint;

  insert into public.community_locked_session_words (
    document_id,
    activity_date,
    words_read,
    locked_at
  )
  values (new.id, v_activity_date, v_words, now())
  on conflict (document_id) do update
  set
    activity_date = excluded.activity_date,
    words_read = excluded.words_read,
    locked_at = excluded.locked_at;

  return new;
end;
$$;

create trigger user_documents_snapshot_community_locked_words
  after update on public.user_documents
  for each row
  execute function public.snapshot_community_locked_session_words();

-- Backfill currently locked sessions.
insert into public.community_locked_session_words (
  document_id,
  activity_date,
  words_read,
  locked_at
)
select
  d.id,
  coalesce(
    nullif(trim(d.completion_report ->> 'analyticsCompletionDate'), '')::date,
    (d.updated_at at time zone 'utc')::date
  ) as activity_date,
  greatest(
    0,
    round(
      coalesce((d.completion_report ->> 'totalWords')::numeric, 0)
      * least(100, greatest(0, d.last_position))::numeric
      / 100.0
    )
  )::bigint as words_read,
  d.updated_at as locked_at
from public.user_documents d
where d.session_locked is true
  and d.completion_report is not null
on conflict (document_id) do nothing;

create or replace function public.get_community_completed_words_by_day(
  p_as_of date default (current_timestamp at time zone 'utc')::date
)
returns table (
  activity_date date,
  words_read bigint
)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_start date := p_as_of - 6;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  return query
  with days as (
    select generate_series(v_start, p_as_of, interval '1 day')::date as activity_date
  ),
  locked_sessions as (
    select
      s.activity_date as counted_date,
      s.words_read as words
    from public.community_locked_session_words s
    where s.activity_date between v_start and p_as_of
  ),
  aggregated as (
    select counted_date as activity_date, sum(words)::bigint as words_read
    from locked_sessions
    group by counted_date
  )
  select
    days.activity_date,
    coalesce(aggregated.words_read, 0)::bigint as words_read
  from days
  left join aggregated on aggregated.activity_date = days.activity_date
  order by days.activity_date;
end;
$$;

revoke all on function public.get_community_completed_words_by_day(date) from public;
grant execute on function public.get_community_completed_words_by_day(date) to authenticated;