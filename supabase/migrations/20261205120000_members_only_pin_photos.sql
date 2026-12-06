-- Pins and pin-photos are for approved members. Catch share images are
-- served by the app with the service role, not by this public bucket.

create or replace function public.is_approved_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and status = 'approved'
  );
$$;

revoke all on function public.is_approved_member() from public;
grant execute on function public.is_approved_member() to authenticated;

drop policy if exists public_read_pins_with_photos on public.pins;

drop policy if exists "approved members read pins" on public.pins;
create policy "approved members read pins"
  on public.pins
  for select
  to authenticated
  using (public.is_approved_member());

drop policy if exists "owner inserts pin" on public.pins;
create policy "owner inserts pin"
  on public.pins
  for insert
  to authenticated
  with check (auth.uid() = user_id and public.is_approved_member());

revoke select on public.pins from anon;

alter table public.pins
  add column if not exists source_submission_id uuid references public.gallery_submissions(id),
  add column if not exists source_member_id uuid references public.profiles(id);

revoke insert (source_submission_id, source_member_id) on public.pins from authenticated, anon;
revoke update (source_submission_id, source_member_id) on public.pins from authenticated, anon;

create or replace function public.protect_pin_source_columns()
returns trigger
language plpgsql
security definer
set search_path = public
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

drop trigger if exists protect_pin_source_columns on public.pins;
create trigger protect_pin_source_columns
  before insert or update on public.pins
  for each row
  execute function public.protect_pin_source_columns();

create table if not exists public.pin_gallery_audit (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null,
  source_submission_id uuid not null,
  source_member_id uuid,
  pin_id uuid not null,
  created_at timestamptz not null default now()
);

alter table public.pin_gallery_audit enable row level security;
revoke all on public.pin_gallery_audit from anon, authenticated;

update storage.buckets set public = false where id = 'pin-photos';

drop policy if exists "public read pin photos" on storage.objects;

drop policy if exists "approved members read pin photos" on storage.objects;
create policy "approved members read pin photos"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'pin-photos' and public.is_approved_member());

drop policy if exists "approved members upload photos" on storage.objects;
create policy "approved members upload photos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'pin-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_approved_member()
  );

drop policy if exists "owner updates own pin photos" on storage.objects;
create policy "owner updates own pin photos"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'pin-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'pin-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "owner deletes own pin photos" on storage.objects;
create policy "owner deletes own pin photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'pin-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
