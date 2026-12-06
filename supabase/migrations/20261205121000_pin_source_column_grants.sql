-- First attempt: column-only INSERT/UPDATE. PostgREST treats that as no table
-- privilege and rejects every member insert. The next migration restores the
-- table grants and keeps the column revoke plus the source-column trigger.

revoke insert, update on table public.pins from public, anon, authenticated;

grant insert (
  id, user_id, lat, lng, location_name, caption, species, photo_url,
  flagged, created_at, catch_date, archived_at, photo_crop_x, photo_crop_y, photo_crop_zoom
) on public.pins to authenticated;

grant update (
  user_id, lat, lng, location_name, caption, species, photo_url,
  flagged, catch_date, archived_at, photo_crop_x, photo_crop_y, photo_crop_zoom
) on public.pins to authenticated;

revoke insert, update, delete, truncate, references, trigger on table public.pins from anon;
