# Members-only pins rollout

Use this when taking the members-only map live. Do the work in a quiet window. One signed-in admin runs the relocate once, from one browser tab.

Production targets, only when Kyle has asked for the live rollout:

- Worker: `bayou-charity-web`
- Site: `https://bayoucharity.org`
- Supabase: `osiramhnynhwmlfyuqcp`

Staging, where this was proven:

- Worker: `bayou-charity-web-staging`
- Site: `https://bayou-charity-web-staging.bayoucharity.workers.dev`
- Supabase: `sycwrikoirwwqnqtznru`

Do not point these steps at the other project.

## Before anything is deleted

Take a backup and store it off the platform. Not in this repo, not on the worker, not in the Supabase project you are about to change.

1. In the Supabase SQL editor, not psql, export the pin pointers (download the grid as CSV):

```sql
select id, user_id, photo_url
from public.pins
order by id;
```

2. Download every object in the `pin-photos` bucket, including objects no pin references. The production review found 8 unreferenced objects out of 18. The sweep would delete them. List those paths and get Kyle's approval before relocate:

```sql
select o.name
from storage.objects o
where o.bucket_id = 'pin-photos'
  and not exists (
    select 1
    from public.pins p
    where p.photo_url = o.name
       or p.photo_url like '%/' || o.name
  )
order by o.name;
```

3. Confirm the production worker already has `SUPABASE_SERVICE_ROLE_KEY` and the `IMAGES` binding. Share images resize through Images and read private objects with the service role. Relocate also uses the service role. If either is missing, stop.

## Order

1. Deploy this web release to the production worker before the bucket is private. Signed pin URLs and the share route work while the bucket is still public. Making the bucket private first breaks the previous worker. The members map is broken from that deploy until the next step commits, because the map joins `pins_source_member_id_fkey`, which this SQL creates. Do it in a quiet hour.
2. Immediately after the deploy, apply these four files in one transaction (`begin;` … `commit;`), in this order:
   - `supabase/migrations/20261205120000_members_only_pin_photos.sql`
   - `supabase/migrations/20261205121000_pin_source_column_grants.sql`
   - `supabase/migrations/20261205122000_restore_member_pin_writes.sql`
   - `supabase/migrations/20261205130000_pin_guard_search_path_and_rate.sql`
3. Apply `supabase/migrations/20261205140000_pin_relocate_lock.sql` before anyone calls relocate. It is the one-run lock.
4. File 2 alone blocks member pin inserts until file 3 runs. Do not pause between them.
5. The column revoke does not stick. `has_column_privilege` stays true because the table grant covers every column. `protect_pin_source_columns()` is the guard. Confirm it before the admin tool is used:

```sql
select public.pin_source_guard_ready();
```

That must be true. Then, as a non-admin member, insert or update a pin that sets `source_member_id`. The stored value must be null.
6. Confirm anon cannot execute `public.is_approved_member()`.

## Run relocate once

Sign in as an approved admin on the production origin. Open one tab. In the console:

```javascript
fetch('/api/admin/relocate-pin-photos', {
  method: 'POST',
  credentials: 'same-origin',
  headers: { 'Content-Type': 'application/json' },
  body: '{}'
}).then(async (response) => {
  console.log(response.status, await response.json());
});
```

The browser sends `Origin` for you. `Content-Type` must be `application/json`. A second tab started while this one is still running gets **409** `A relocate is already running.` Wait for the first call to finish. A later call is a no-op for pins already at `{userId}/r/{uuid}.ext`: `moved` is 0 and those rows are `skipped`.

The body `{}` moves photos and does not delete unreferenced objects (`swept` is false). The route copies each other pin object to `{userId}/r/{uuid}.ext`, reads the copy back, and continues only when the SHA-256 matches. A mismatch deletes the copy and stops the run with **500**. It does not update that pin. Send `"sweep": true` only after Kyle's written approval of the orphan list is recorded. That pass deletes unreferenced objects older than one hour. A young leftover is kept. An incomplete list aborts before any unused photo is deleted.

## After

1. Plain GET of a previously public pin URL, with no cache-busting query. Expect 400 or 404 from the origin. A CDN entry from before the delete can still serve a cached 200 until its `max-age` (seen on staging as 3600 seconds).
2. `/_next/image?url=<that old URL>` must reject the URL. `pin-photos` is not a Next image remote pattern.
3. Signed out, `/share/catch/<id>` and `/api/share-image?kind=pin&id=<id>` return a JPEG with no EXIF and no coordinates. Share responses are cached for 24 hours (`Cache-Control: public, max-age=86400`, and the worker cache is keyed only by kind, id, variant, and download). A photo you replace can keep serving the previous JPEG for up to a day.
4. An approved member still sees pins and photos. A signed-out visitor does not. Fish Pics stays visible and says “Sign in as a member to see Fish Pics.”
5. A non-admin `POST /api/admin/pin-from-gallery` returns 403.

The default frame shows the whole photo inside the viewer (contain). Nothing is clipped. Leftover space is a blurred copy of the photo. A saved `photo_crop_*` value still wins. Reset to full photo clears those three columns back to null. That default stores nothing. Only `profiles.role = 'admin'` sees the crop controls. The buttons stay hidden until `GET /api/can-crop` confirms that role from the session cookie. `/api/pin-crop` and `/api/gallery-crop` return 401 when signed out and 403 for any other role. The staging triggers `pins_crop_admin_only` and `gallery_crop_admin_only` stay in place as the backstop.

`supabase/migrations/20261205150000_photo_crop_zoom_bounds.sql` sets `pins` and `gallery_submissions` to `photo_crop_zoom IS NULL OR (photo_crop_zoom > 0 AND photo_crop_zoom <= 4)`. It is idempotent (drop the check, then add it back). It is applied on staging. Kyle approved the same pin check on production at 5:34 PM CT on December 5, 2026, so that production step is done. Confirm the production gallery table matches before relying on a gallery zoom below 1 there.

## Rollback

Fix forward. Deploying the previous worker does not bring the old objects back, and those paths are what the previous app requests.

If a pin photo was deleted by mistake, restore that object and its `photo_url` from the off-platform backup. Do not make `pin-photos` public again to “undo” the relocate. That brings the coordinate leak back and does not recreate deleted files.

Leave `source_submission_id`, `source_member_id`, `protect_pin_source_columns()`, `pin_gallery_audit`, `pin_gallery_rate`, and `pin_relocate_lock` in place.
