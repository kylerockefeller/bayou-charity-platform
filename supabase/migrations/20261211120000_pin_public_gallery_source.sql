-- Admin pin credits may name only an approved public gallery photo.
--
-- protect_pin_source_columns() still strips source_submission_id and
-- source_member_id on every member or anonymous write. A service-role write
-- may set them only when gallery_submissions.status is exactly 'approved'
-- (the public gallery). The credited member is copied from that row, so the
-- caller cannot point the credit at a different profile.
--
-- Idempotent. Apply on the staging database after review. This file does not
-- run on pull request or on a branch push.

create or replace function public.protect_pin_source_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  submission_status text;
  submission_member uuid;
begin
  if coalesce(auth.role(), '') is distinct from 'service_role' then
    if tg_op = 'INSERT' then
      new.source_submission_id := null;
      new.source_member_id := null;
    else
      new.source_submission_id := old.source_submission_id;
      new.source_member_id := old.source_member_id;
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE'
     and new.source_submission_id is not distinct from old.source_submission_id
     and new.source_member_id is not distinct from old.source_member_id then
    return new;
  end if;

  if new.source_submission_id is null then
    new.source_member_id := null;
    return new;
  end if;

  select status, member_id
    into submission_status, submission_member
  from public.gallery_submissions
  where id = new.source_submission_id;

  -- Only an approved public gallery photo can be attached to a pin.
  if submission_status is distinct from 'approved' then
    raise exception 'Only an approved public gallery photo can be attached to a pin'
      using errcode = '42501';
  end if;

  new.source_member_id := submission_member;
  return new;
end;
$$;

revoke all on function public.protect_pin_source_columns() from public, anon;
grant execute on function public.protect_pin_source_columns() to authenticated;

create or replace function public.pin_public_gallery_guard_ready()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from pg_proc p
    join pg_trigger t on t.tgfoid = p.oid
    where p.proname = 'protect_pin_source_columns'
      and t.tgname = 'protect_pin_source_columns'
      and t.tgrelid = 'public.pins'::regclass
      and t.tgenabled = 'O'
      and not t.tgisinternal
      and pg_get_functiondef(p.oid) like '%approved public gallery photo%'
  );
$$;

revoke all on function public.pin_public_gallery_guard_ready() from public, anon, authenticated;
grant execute on function public.pin_public_gallery_guard_ready() to service_role;
