-- One in-flight relocate at a time. A second call sees the open row and
-- the route returns 409. A lock older than 20 minutes can be taken again
-- so a crashed run does not block the next one forever.

create table if not exists public.pin_relocate_lock (
  id integer primary key default 1 check (id = 1),
  admin_id uuid,
  started_at timestamptz,
  finished_at timestamptz
);

insert into public.pin_relocate_lock (id)
values (1)
on conflict (id) do nothing;

alter table public.pin_relocate_lock enable row level security;
revoke all on public.pin_relocate_lock from anon, authenticated;

create or replace function public.begin_pin_relocate(actor uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  taken integer;
begin
  if actor is null then
    return false;
  end if;
  update public.pin_relocate_lock
  set admin_id = actor,
      started_at = now(),
      finished_at = null
  where id = 1
    and (
      started_at is null
      or finished_at is not null
      or started_at < now() - interval '20 minutes'
    );
  get diagnostics taken = row_count;
  return taken = 1;
end;
$$;

create or replace function public.finish_pin_relocate()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.pin_relocate_lock
  set finished_at = now()
  where id = 1
    and finished_at is null;
end;
$$;

revoke all on function public.begin_pin_relocate(uuid) from public, anon, authenticated;
revoke all on function public.finish_pin_relocate() from public, anon, authenticated;
grant execute on function public.begin_pin_relocate(uuid) to service_role;
grant execute on function public.finish_pin_relocate() to service_role;
