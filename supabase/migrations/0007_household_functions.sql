-- Who is in a household changes only through these functions. The tables themselves cannot be written by the app.

create function public.create_household(p_id text, p_name text, p_display_name text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  insert into public.households (id, name, created_by) values (p_id, p_name, caller)
    on conflict (id) do nothing;
  if found then
    insert into public.household_members (household_id, user_id, display_name, role)
      values (p_id, caller, p_display_name, 'owner');
  -- Safe to send twice. Somebody who made it and left does not become its owner again this way.
  elsif private.household_role(p_id) is distinct from 'owner' then
    raise exception 'This household ID is taken' using errcode = '23505';
  end if;
end
$$;

create function public.create_invite(p_household_id text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  new_code text;
begin
  if private.household_role(p_household_id) is distinct from 'owner' then
    raise exception 'Only the owner can invite people' using errcode = '42501';
  end if;
  new_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into public.household_invites (code, household_id, created_by)
    values (new_code, p_household_id, (select auth.uid()));
  return new_code;
end
$$;

create function public.join_household(p_code text, p_display_name text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  target text;
begin
  if caller is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  -- Somebody who is in already keeps their role, and does not use up the code. This is also the second try after a
  -- lost reply. Somebody who was removed is not in, and their used code does not work again.
  select household_id into target from public.household_invites
    where code = upper(p_code) and expires_at > now() and (used_by is null or used_by = caller)
      and private.household_role(household_id) is not null;
  if target is not null then
    return target;
  end if;
  -- One statement claims the code, so two people cannot use it at the same moment.
  update public.household_invites set used_by = caller
    where code = upper(p_code) and expires_at > now() and used_by is null
    returning household_id into target;
  if target is null then
    raise exception 'This code is not valid any more' using errcode = 'P0002';
  end if;
  insert into public.household_members (household_id, user_id, display_name, role)
    values (target, caller, p_display_name, 'member');
  return target;
end
$$;

-- For the two functions below. The lock makes two owners who act at the same moment wait for each other,
-- so that a household never ends up without an owner.
create function private.keep_an_owner(p_household_id text, p_leaving uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.households where id = p_household_id for update;
  if not exists (
    select 1 from public.household_members
    where household_id = p_household_id and role = 'owner' and user_id <> p_leaving
  ) then
    raise exception 'A household needs an owner' using errcode = 'P0001';
  end if;
  -- Whoever leaves, or is no longer an owner, may remember a code.
  delete from public.household_invites where household_id = p_household_id and used_by is null;
end
$$;
revoke execute on function private.keep_an_owner(text, uuid) from public;

create function public.set_member_role(p_household_id text, p_user_id uuid, p_role text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if private.household_role(p_household_id) is distinct from 'owner' then
    raise exception 'Only the owner can change roles' using errcode = '42501';
  end if;
  if p_role is distinct from 'owner' and exists (
    select 1 from public.household_members
    where household_id = p_household_id and user_id = p_user_id and role = 'owner'
  ) then
    perform private.keep_an_owner(p_household_id, p_user_id);
  end if;
  update public.household_members set role = p_role where household_id = p_household_id and user_id = p_user_id;
  if not found then
    raise exception 'This person is not in the household' using errcode = 'P0002';
  end if;
end
$$;

-- An owner removes somebody, or anybody leaves.
create function public.remove_member(p_household_id text, p_user_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_user_id is distinct from (select auth.uid())
    and private.household_role(p_household_id) is distinct from 'owner' then
    raise exception 'Only the owner can remove people' using errcode = '42501';
  end if;
  if private.household_role(p_household_id) is null then
    return; -- they left already, and the reply was lost
  end if;
  perform private.keep_an_owner(p_household_id, p_user_id);
  delete from public.household_members where household_id = p_household_id and user_id = p_user_id;
end
$$;

revoke execute on function
  public.create_household(text, text, text),
  public.create_invite(text),
  public.join_household(text, text),
  public.set_member_role(text, uuid, text),
  public.remove_member(text, uuid)
from public, anon;
grant execute on function
  public.create_household(text, text, text),
  public.create_invite(text),
  public.join_household(text, text),
  public.set_member_role(text, uuid, text),
  public.remove_member(text, uuid)
to authenticated;
