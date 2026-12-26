-- Where a photo is follows from its household, its year and its ID, so no column has to say it. A phone that wrote it
-- there after an upload would change the record by itself, and that could look like a conflict between two people.
alter table public.receipts drop column remote_path;

-- The small photo too, so that the grid of another phone does not load every large one: {receipt_id}.thumb.jpg
drop policy "Owners and members add receipts" on storage.objects;
create policy "Owners and members add receipts" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and name ~ '^[^/]+/[0-9]{4}/[0-9A-Z]{26}(\.jpg|\.thumb\.jpg|\.pdf)$'
    and (select private.household_role((storage.foldername(name))[1])) in ('owner', 'member')
  );
