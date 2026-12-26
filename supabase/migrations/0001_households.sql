-- Households, who is in them, and what every synced table needs.
create schema if not exists private;

create table public.households (
  id text primary key,
  name text not null check (char_length(name) between 1 and 80),
  currency text not null default 'PHP' check (currency = 'PHP'),
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id text not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  role text not null check (role in ('owner', 'member', 'viewer')),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index household_members_user_idx on public.household_members (user_id);

-- Security definer, so policies can read membership without triggering themselves.
create function private.household_role(target text) returns text
language sql stable security definer set search_path = ''
as $$
  select role from public.household_members
  where household_id = target and user_id = (select auth.uid())
$$;

grant usage on schema private to authenticated;
revoke execute on function private.household_role(text) from public;
grant execute on function private.household_role(text) to authenticated;

-- The server owns rev and updated_at. Whatever the app sends for them is overwritten.
create function private.stamp_row() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  if tg_op = 'INSERT' then
    new.rev := 1;
  else
    new.rev := old.rev + 1;
    new.id := old.id;
    new.household_id := old.household_id; -- a record never moves to another household
  end if;
  return new;
end
$$;

alter table public.households enable row level security;
alter table public.household_members enable row level security;
create policy "Members read" on public.households for select to authenticated
  using ((select private.household_role(id)) is not null);
create policy "Members read" on public.household_members for select to authenticated
  using ((select private.household_role(household_id)) is not null);

-- Supabase gives new tables every right by default. Each migration takes them back and grants what is needed.
revoke all on public.households, public.household_members from anon, authenticated;
grant select on public.households, public.household_members to authenticated;
