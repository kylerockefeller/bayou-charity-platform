-- Idempotent. Production already has this trigger (applied by hand on
-- 6 December 2026 with Kyle's approval). Re-running it there is safe.
-- Staging gets the same function so the two projects match.
-- is_admin() already exists on both projects.

create or replace function public.profiles_role_status_guard()
 returns trigger language plpgsql security definer set search_path = public as $$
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

drop trigger if exists trg_profiles_role_status_guard on public.profiles;
create trigger trg_profiles_role_status_guard
  before update on public.profiles
  for each row execute function public.profiles_role_status_guard();
