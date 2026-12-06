-- Idempotent. Safe to re-run on production after the hand-applied
-- profiles_role_status_guard. Tightens the search path, blocks a member
-- from changing their own approval status in the row policy, and removes
-- anonymous writes. The trigger remains the backstop.

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.profiles_role_status_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (new.role is distinct from old.role or new.status is distinct from old.status)
     and coalesce(auth.role(), '') in ('authenticated', 'anon')
     and not public.is_admin() then
    raise exception 'Only an admin can change a member role or approval status' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.profiles_role_status_guard() from public, anon, authenticated;

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (
    role = (select p.role from public.profiles p where p.id = auth.uid())
    and status = (select p.status from public.profiles p where p.id = auth.uid())
  );

revoke insert, update, delete on public.profiles from anon;
