-- Locking a session must not bump updated_at so Sources list order and
-- "Last activity" / "Updated" timestamps stay at the last reading activity.

create or replace function public.set_user_documents_updated_at()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE'
    and old.session_locked is false
    and new.session_locked is true
  then
    return new;
  end if;

  new.updated_at = now();
  return new;
end;
$$;