-- Bills, their due dates and their payments.
-- No policy for deleting anywhere: the app sets deleted_at, so that other devices learn about it.
create table public.bills (
  id text primary key,
  household_id text not null references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  provider text check (char_length(provider) <= 80),
  category_id text not null,
  default_amount_centavos bigint check (default_amount_centavos > 0),
  frequency text not null check (frequency in ('once', 'weekly', 'monthly', 'quarterly', 'yearly')),
  first_due_on date not null,
  last_due_on date,
  reminder_days smallint[] not null default '{}' check (0 <= all (reminder_days) and 30 >= all (reminder_days)),
  account_label text check (char_length(account_label) <= 40),
  notes text not null default '' check (char_length(notes) <= 500),
  rev integer not null default 1,
  last_mutation_id text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (household_id, id)
);

create index bills_pull_idx on public.bills (household_id, updated_at, id);
create trigger bills_stamp before insert or update on public.bills
  for each row execute function private.stamp_row();

alter table public.bills enable row level security;
create policy "Members read" on public.bills for select to authenticated
  using ((select private.household_role(household_id)) is not null);
create policy "Owners and members add" on public.bills for insert to authenticated
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
create policy "Owners and members edit" on public.bills for update to authenticated
  using ((select private.household_role(household_id)) in ('owner', 'member'))
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
revoke all on public.bills from anon, authenticated;
grant select, insert, update on public.bills to authenticated;

-- The ID comes from the bill and the date, so two phones that make the same due date make the same row.
create table public.bill_periods (
  id text primary key,
  household_id text not null references public.households (id) on delete cascade,
  bill_id text not null,
  due_on date not null,
  amount_centavos bigint check (amount_centavos >= 0),
  usage_quantity numeric check (usage_quantity >= 0),
  usage_unit text check (usage_unit in ('kWh', 'm³')),
  rev integer not null default 1,
  last_mutation_id text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (household_id, id),
  check (id = bill_id || '_' || to_char(due_on, 'YYYY-MM-DD')),
  check ((usage_quantity is null) = (usage_unit is null)),
  -- With the household in the key, a due date cannot belong to a bill of somebody else.
  foreign key (household_id, bill_id) references public.bills (household_id, id) on delete cascade
);

create index bill_periods_pull_idx on public.bill_periods (household_id, updated_at, id);
create trigger bill_periods_stamp before insert or update on public.bill_periods
  for each row execute function private.stamp_row();

alter table public.bill_periods enable row level security;
create policy "Members read" on public.bill_periods for select to authenticated
  using ((select private.household_role(household_id)) is not null);
create policy "Owners and members add" on public.bill_periods for insert to authenticated
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
create policy "Owners and members edit" on public.bill_periods for update to authenticated
  using ((select private.household_role(household_id)) in ('owner', 'member'))
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
revoke all on public.bill_periods from anon, authenticated;
grant select, insert, update on public.bill_periods to authenticated;
create index bill_periods_bill_idx on public.bill_periods (household_id, bill_id);

create table public.payments (
  id text primary key,
  household_id text not null references public.households (id) on delete cascade,
  bill_period_id text not null,
  amount_centavos bigint not null check (amount_centavos > 0),
  paid_on date not null,
  method text not null default 'cash' check (method in ('cash', 'gcash', 'maya', 'bank', 'card', 'other')),
  paid_by uuid references auth.users (id) on delete set null,
  reference text check (char_length(reference) <= 80),
  note text not null default '' check (char_length(note) <= 500),
  rev integer not null default 1,
  last_mutation_id text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  foreign key (household_id, bill_period_id) references public.bill_periods (household_id, id) on delete cascade
);

create index payments_pull_idx on public.payments (household_id, updated_at, id);
create trigger payments_stamp before insert or update on public.payments
  for each row execute function private.stamp_row();

alter table public.payments enable row level security;
create policy "Members read" on public.payments for select to authenticated
  using ((select private.household_role(household_id)) is not null);
create policy "Owners and members add" on public.payments for insert to authenticated
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
create policy "Owners and members edit" on public.payments for update to authenticated
  using ((select private.household_role(household_id)) in ('owner', 'member'))
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
revoke all on public.payments from anon, authenticated;
grant select, insert, update on public.payments to authenticated;
create index payments_period_idx on public.payments (household_id, bill_period_id);
