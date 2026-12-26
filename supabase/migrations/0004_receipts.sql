-- What is known about a photo. The photo itself is in storage.
create table public.receipts (
  id text primary key,
  household_id text not null references public.households (id) on delete cascade,
  kind text not null check (kind in ('bill', 'payment', 'purchase')),
  linked_entity text check (linked_entity in ('billPeriod', 'payment', 'expense')),
  -- Not a foreign key: a receipt outlives the record that it was linked to.
  linked_id text,
  mime_type text not null check (mime_type in ('image/jpeg', 'application/pdf')),
  width integer check (width > 0),
  height integer check (height > 0),
  size_bytes integer not null check (size_bytes > 0),
  captured_at timestamptz not null,
  remote_path text,
  rev integer not null default 1,
  last_mutation_id text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check ((linked_entity is null) = (linked_id is null)),
  check (starts_with(remote_path, household_id || '/'))
);

create index receipts_pull_idx on public.receipts (household_id, updated_at, id);
create trigger receipts_stamp before insert or update on public.receipts
  for each row execute function private.stamp_row();

alter table public.receipts enable row level security;
create policy "Members read" on public.receipts for select to authenticated
  using ((select private.household_role(household_id)) is not null);
create policy "Owners and members add" on public.receipts for insert to authenticated
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
create policy "Owners and members edit" on public.receipts for update to authenticated
  using ((select private.household_role(household_id)) in ('owner', 'member'))
  with check ((select private.household_role(household_id)) in ('owner', 'member'));
revoke all on public.receipts from anon, authenticated;
grant select, insert, update on public.receipts to authenticated;
