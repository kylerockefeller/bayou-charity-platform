-- Production pins_photo_crop_zoom_min requires zoom >= 1, so a zoomed-out
-- crop cannot be saved. The editor allows just above 0 through 4.
-- Gallery already allowed 0 through 10; bring it to the same 4 maximum.
-- Idempotent: drop the old check and add the same name back.

alter table public.pins drop constraint if exists pins_photo_crop_zoom_min;
alter table public.pins add constraint pins_photo_crop_zoom_min
  check (photo_crop_zoom is null or (photo_crop_zoom > 0 and photo_crop_zoom <= 4));

alter table public.gallery_submissions drop constraint if exists gallery_submissions_photo_crop_zoom_min;
alter table public.gallery_submissions add constraint gallery_submissions_photo_crop_zoom_min
  check (photo_crop_zoom is null or (photo_crop_zoom > 0 and photo_crop_zoom <= 4));
