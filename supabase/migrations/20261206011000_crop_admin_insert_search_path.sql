-- Crop columns are an admin override. A member insert that includes a
-- crop is rejected, same as a member update. Service role still passes,
-- which is how the admin crop routes write. Does not change zoom checks.
-- Idempotent. Do not apply supabase/proposed/NOT_APPLIED_pin_photo_crop.sql:
-- that draft resets the zoom check to the old limit.

create or replace function public.pins_crop_admin_only()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  crop_changed boolean;
begin
  if tg_op = 'INSERT' then
    crop_changed := new.photo_crop_x is not null
      or new.photo_crop_y is not null
      or new.photo_crop_zoom is not null;
  else
    crop_changed := new.photo_crop_x is distinct from old.photo_crop_x
      or new.photo_crop_y is distinct from old.photo_crop_y
      or new.photo_crop_zoom is distinct from old.photo_crop_zoom;
  end if;
  if crop_changed
     and auth.role() is distinct from 'service_role'
     and not exists (
       select 1 from public.profiles
       where id = auth.uid() and role = 'admin'
     ) then
    raise exception 'Only an admin can change a pin photo crop' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.gallery_crop_admin_only()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  crop_changed boolean;
begin
  if tg_op = 'INSERT' then
    crop_changed := new.photo_crop_x is not null
      or new.photo_crop_y is not null
      or new.photo_crop_zoom is not null;
  else
    crop_changed := new.photo_crop_x is distinct from old.photo_crop_x
      or new.photo_crop_y is distinct from old.photo_crop_y
      or new.photo_crop_zoom is distinct from old.photo_crop_zoom;
  end if;
  if crop_changed
     and auth.role() is distinct from 'service_role'
     and not exists (
       select 1 from public.profiles
       where id = auth.uid() and role = 'admin'
     ) then
    raise exception 'Only an admin can change a gallery photo crop' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists pins_crop_admin_only on public.pins;
create trigger pins_crop_admin_only
  before insert or update on public.pins
  for each row execute function public.pins_crop_admin_only();

drop trigger if exists gallery_crop_admin_only on public.gallery_submissions;
create trigger gallery_crop_admin_only
  before insert or update on public.gallery_submissions
  for each row execute function public.gallery_crop_admin_only();
