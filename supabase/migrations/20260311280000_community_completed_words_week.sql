-- Community-wide words read from finished sessions (last 7 calendar days, inclusive).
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
  finished_sessions as (
    select
      coalesce(
        nullif(trim(d.completion_report ->> 'analyticsCompletionDate'), '')::date,
        (d.updated_at at time zone 'utc')::date
      ) as counted_date,
      greatest(0, coalesce((d.completion_report ->> 'totalWords')::integer, 0))::bigint as words
    from public.user_documents d
    where d.session_locked is true
      and d.completion_report is not null
      and d.last_position >= 100
      and coalesce(
        nullif(trim(d.completion_report ->> 'analyticsCompletionDate'), '')::date,
        (d.updated_at at time zone 'utc')::date
      ) between v_start and p_as_of
  ),
  aggregated as (
    select counted_date as activity_date, sum(words)::bigint as words_read
    from finished_sessions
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