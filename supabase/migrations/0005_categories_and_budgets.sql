create table public.custom_categories (
  id text primary key,
  household_id text not null references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind text not null check (kind in ('bill', 'expense')),
  icon text not null check (char_length(icon) between 1 and 40),
  hidden boolean not null default false,
  rev integer not null default 1,
  last_mutation_id text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index custom_categories_pull_idx on public.custom_categories (household_id, updated_at, id);
create trigger custom_categories_stamp before insert or update on public.custom_categories
  for each row execute function private.stamp_row();

alter table public.custom_categories enable row level security;
create policy "Members read" on public.custom_categories for select to authenticated
  using ((select private.household_role(household_id)) is not null);
create policy "Owners and members add" on public.custom_categories for insert to authenticated
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
create policy "Owners and members edit" on public.custom_categories for update to authenticated
  using ((select private.household_role(household_id)) in ('owner', 'member'))
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
revoke all on public.custom_categories from anon, authenticated;
grant select, insert, update on public.custom_categories to authenticated;

-- What a household changed about a built-in category. One row for each, whichever phone made it.
create table public.category_preferences (
  id text primary key,
  household_id text not null references public.households (id) on delete cascade,
  built_in_id text not null,
  hidden boolean not null default false,
  renamed_to text check (char_length(renamed_to) between 1 and 40),
  rev integer not null default 1,
  last_mutation_id text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (id = household_id || '_' || built_in_id)
);

create index category_preferences_pull_idx on public.category_preferences (household_id, updated_at, id);
create trigger category_preferences_stamp before insert or update on public.category_preferences
  for each row execute function private.stamp_row();

alter table public.category_preferences enable row level security;
create policy "Members read" on public.category_preferences for select to authenticated
  using ((select private.household_role(household_id)) is not null);
create policy "Owners and members add" on public.category_preferences for insert to authenticated
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
create policy "Owners and members edit" on public.category_preferences for update to authenticated
  using ((select private.household_role(household_id)) in ('owner', 'member'))
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
revoke all on public.category_preferences from anon, authenticated;
grant select, insert, update on public.category_preferences to authenticated;

create table public.budgets (
  id text primary key,
  household_id text not null references public.households (id) on delete cascade,
  category_id text, -- null for all spending together
  from_month text not null check (from_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  amount_centavos bigint not null check (amount_centavos > 0),
  rev integer not null default 1,
  last_mutation_id text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index budgets_pull_idx on public.budgets (household_id, updated_at, id);
create trigger budgets_stamp before insert or update on public.budgets
  for each row execute function private.stamp_row();

-- Unlike the other tables: a member reads the budgets, and only an owner sets them.
alter table public.budgets enable row level security;
create policy "Members read" on public.budgets for select to authenticated
  using ((select private.household_role(household_id)) is not null);
create policy "Owners add" on public.budgets for insert to authenticated
  with check ((select private.household_role(household_id)) = 'owner');
create policy "Owners edit" on public.budgets for update to authenticated
  using ((select private.household_role(household_id)) = 'owner')
  with check ((select private.household_role(household_id)) = 'owner');
revoke all on public.budgets from anon, authenticated;
grant select, insert, update on public.budgets to authenticated;
