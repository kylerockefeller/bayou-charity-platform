-- Table-level INSERT/UPDATE is what PostgREST requires for a member pin.
-- has_column_privilege stays true for source_member_id and source_submission_id
-- because a table grant covers every column; a column REVOKE does not undo it.
-- protect_pin_source_columns() is the guard that nulls those fields unless the
-- JWT role is service_role. This migration does not take the table grant away.

create or replace function public.is_approved_member()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and status = 'approved'
  );
$$;

revoke all on function public.is_approved_member() from public, anon;
grant execute on function public.is_approved_member() to authenticated;

create or replace function public.protect_pin_source_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.source_submission_id := null;
    new.source_member_id := null;
  else
    new.source_submission_id := old.source_submission_id;
    new.source_member_id := old.source_member_id;
  end if;
  return new;
end;
$$;

revoke all on function public.protect_pin_source_columns() from public, anon;
grant execute on function public.protect_pin_source_columns() to authenticated;

create or replace function public.pin_source_guard_ready()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from pg_trigger
    where tgname = 'protect_pin_source_columns'
      and tgrelid = 'public.pins'::regclass
      and tgenabled = 'O'
      and not tgisinternal
  );
$$;

revoke all on function public.pin_source_guard_ready() from public, anon, authenticated;
grant execute on function public.pin_source_guard_ready() to service_role;

create table if not exists public.pin_gallery_rate (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null,
  created_at timestamptz not null default now()
);

alter table public.pin_gallery_rate enable row level security;
revoke all on public.pin_gallery_rate from anon, authenticated;

create or replace function public.consume_pin_gallery_attempt(actor uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  recent integer;
begin
  if actor is null then
    return false;
  end if;
  select count(*) into recent
  from public.pin_gallery_rate
  where admin_id = actor
    and created_at > now() - interval '10 minutes';
  if recent >= 10 then
    return false;
  end if;
  insert into public.pin_gallery_rate (admin_id) values (actor);
  return true;
end;
$$;

revoke all on function public.consume_pin_gallery_attempt(uuid) from public, anon, authenticated;
grant execute on function public.consume_pin_gallery_attempt(uuid) to service_role;
