-- How many questions a person sent today. The questions themselves are not stored anywhere.
create table public.ask_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  calls integer not null default 0,
  primary key (user_id, day)
);
alter table public.ask_usage enable row level security; -- no policies: only the function below touches it
revoke all on public.ask_usage from anon, authenticated;

create function public.use_ask_quota() returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  daily_limit constant integer := 100;
  allowed boolean;
begin
  if caller is null then
    return false;
  end if;
  insert into public.ask_usage as usage (user_id, day, calls)
    values (caller, (now() at time zone 'Asia/Manila')::date, 1)
    on conflict (user_id, day) do update set calls = usage.calls + 1 where usage.calls < daily_limit
    returning true into allowed;
  return coalesce(allowed, false);
end
$$;
revoke execute on function public.use_ask_quota() from public, anon;
grant execute on function public.use_ask_quota() to authenticated;
