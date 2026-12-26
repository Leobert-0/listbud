create table public.expenses (
  id text primary key,
  household_id text not null references public.households (id) on delete cascade,
  category_id text not null,
  amount_centavos bigint not null check (amount_centavos > 0),
  spent_on date not null,
  merchant text not null default '' check (char_length(merchant) <= 80),
  method text not null default 'cash' check (method in ('cash', 'gcash', 'maya', 'bank', 'card', 'other')),
  paid_by uuid references auth.users (id) on delete set null,
  note text not null default '' check (char_length(note) <= 500),
  rev integer not null default 1,
  last_mutation_id text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index expenses_pull_idx on public.expenses (household_id, updated_at, id);
create trigger expenses_stamp before insert or update on public.expenses
  for each row execute function private.stamp_row();

alter table public.expenses enable row level security;
create policy "Members read" on public.expenses for select to authenticated
  using ((select private.household_role(household_id)) is not null);
create policy "Owners and members add" on public.expenses for insert to authenticated
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
create policy "Owners and members edit" on public.expenses for update to authenticated
  using ((select private.household_role(household_id)) in ('owner', 'member'))
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
revoke all on public.expenses from anon, authenticated;
grant select, insert, update on public.expenses to authenticated;
