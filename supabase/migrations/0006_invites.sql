-- No policies and no grants: only the functions in 0007 read and write it.
create table public.household_invites (
  code text primary key check (code ~ '^[A-Z0-9]{10}$'),
  household_id text not null references public.households (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users (id) on delete set null
);
create index household_invites_household_idx on public.household_invites (household_id);
alter table public.household_invites enable row level security;
revoke all on public.household_invites from anon, authenticated;
