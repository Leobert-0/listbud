-- The photos. Private: nobody gets one by knowing its address. 5 MB, only JPEG and PDF.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'application/pdf']);

-- Path: {household_id}/{year}/{receipt_id}.jpg. The first folder decides who may touch the file.
create policy "Members read receipts" on storage.objects for select to authenticated
  using (
    bucket_id = 'receipts'
    and (select private.household_role((storage.foldername(name))[1])) is not null
  );
create policy "Owners and members add receipts" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and name ~ '^[^/]+/[0-9]{4}/[0-9A-Z]{26}\.(jpg|pdf)$'
    and (select private.household_role((storage.foldername(name))[1])) in ('owner', 'member')
  );
-- No policy for changing or deleting: a file never changes, and cleaning up is a later job of the server.
