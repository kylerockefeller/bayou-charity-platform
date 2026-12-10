# Photo fit and members-only pins: go-live notes

Written for Sue. This file is the whole briefing. It does not assume a GitHub login.

This copy was rebuilt onto current `main` after the share-image hotfix. Share images stay on that hotfix: an approved `gallery-public` photo, or the bundled marsh photo. They do not fetch `pin-photos` or `avatar_url`. The 6 December staging checks that returned a pin photo, or a 404 for a pending gallery share, were against the older loader. This branch does not put that loader back.

Staging was verified on 6 December 2026 against the staging worker only. Production was not deployed and the production database was not queried or changed. Do not merge pull request 17, and do not run these steps, until Kyle says the live rollout is on.

## Where things live

| | Staging (already done) | Production (do not touch until Kyle says go) |
|---|---|---|
| Worker | `bayou-charity-web-staging` | `bayou-charity-web` |
| Site | `https://bayou-charity-web-staging.bayoucharity.workers.dev` | `https://bayoucharity.org` |
| Supabase | `sycwrikoirwwqnqtznru` | `osiramhnynhwmlfyuqcp` |

A command copied from this note must name one of those projects on purpose. The two service-role keys are different. The staging GitHub secret is `TEST_SUPABASE_SERVICE_ROLE_KEY`. The production GitHub secret is `SUPABASE_SERVICE_ROLE_KEY`. They must not be swapped.

## Staging verification, 6 December 2026

Commit `aa7151960bc6be1456cab63e17fdc6653d8a0086`. Staging deploy run 47585671310 succeeded. Unit tests: 26 passed, 0 failed (`node --experimental-strip-types --test` on `apps/web/lib/*.test.ts` and `apps/web/lib/ask/*.test.ts`). `npm run type-check --workspace=apps/web` passed. `npm run build --workspace=apps/web` generated 34 pages.

Live checks against the staging site, all PASS:

1. Full-photo fit. The “Big fish” pin (`4b0dcfc3-fbb2-4150-9bda-f93519ac819c`, 739×1600, crop columns null) renders the whole portrait inside the feed card. The sharp image is 199×431 inside a 574×431 frame (ratio 0.462, the photo’s own ratio). Cap, face, fish, and feet are in the frame. The sides are a blurred copy. A member opening that photo sees no Adjust crop button.
2. Crop controls. Signed-out gallery, a member gallery, and a member feed photo show zero Adjust crop buttons. An admin gallery shows two, and opening one shows “Reset to full photo”. Signed-out `POST /api/pin-crop` and `POST /api/gallery-crop` return 401. An approved member and a pending member get 403 from both. An admin save and reset return 200 on both, and the crop columns are null afterward.
3. Zoom below 1. An admin save of zoom 0.35 on staging pin `3eedc412-9e08-47d1-84be-953d399ef43e` returned 200 and the stored zoom was 0.35. Reset returned 200 and the three columns are null again.
4. Share images. `GET /api/share-image?kind=pin&id=54bc80c4-c1cd-48c6-938e-8e656b5efac5&variant=square` returned 200 `image/jpeg`, 28642 bytes, `Cache-Control: public, max-age=86400`. The admin-pinned copy `48162cfa-2408-4a76-8fb4-fd0b47b17cde` also returned a JPEG.
5. Fish Pics. Signed out, the tab says “Sign in as a member to see Fish Pics.” and the browser made 0 requests to `/rest/v1/pins`. A member sees photos (9 images on that view) and no crop button.
6. Old public pin URL. Plain GET of the pre-relocate `pin-photos` public URL returned 400, body “Bucket not found”. `/_next/image` for that same URL returned 400, body `"url" parameter is not allowed`.
7. Share cache. Two requests for the same pin with different `&r=` values were both `X-Share-Cache: hit` and the same bytes. `variant=og` was a different JPEG. An extra query parameter did not mint a new cache entry.
8. Pending gallery share. Approved submission `0f320631-44d0-426b-bd65-38af29201ce3` returned 200. Pending submission `cdd56451-ab00-469b-a2d3-9cc20b62b354` returned 404.
9. EXIF. The phone-photo share, the approved gallery share, and the admin-pinned share have no APP1 segment and no `Exif` or `GPS` text.
10. Relocate. A member `POST /api/admin/relocate-pin-photos` returned 403 before the lock. An admin run returned 200 `{ok:true, moved:0, skipped:4, deleted:0}`. A one-hour-young orphan uploaded first was still readable after that run (200), then deleted. With `pin_relocate_lock.finished_at` null and `started_at` set to now, the same admin POST returned 409 `A relocate is already running.` `finish_pin_relocate()` was called afterward. The lock row is finished.

Staging triggers still enabled: `pins_crop_admin_only`, `gallery_crop_admin_only`, `protect_pin_source_columns`.

## What changed since `main`

Content and pages, not the pin lock-down: Bayou Charity wording, the resident guide (John MacMurray, redfish flats copy with no weight claim), the public privacy page, and a cookie-free Cloudflare Web Analytics beacon that renders nothing unless a build-time token is set. `/volunteer` is still not excluded from that beacon.

Staging-only public chat at `/almanac/ask` and `POST /api/ask`. Middleware and the route return 404 unless the `Host` header is exactly `bayou-charity-web-staging.bayoucharity.workers.dev` (`isExactStagingHost`). They do not read `x-forwarded-host`. Any `*.workers.dev` host, including the production worker, is noindex only (`isStagingHostname`). `bayoucharity.org` is not the guide-chat host.

Pin and photo work, which is the security review:

- Map pins and `pin-photos` are for approved members. Share links stay public but do not carry coordinates, account ids, or EXIF.
- An admin can copy an approved gallery photo into a pin. The copy is re-encoded. Pending gallery photos are refused.
- Old pin objects were moved to `{userId}/r/{uuid}.ext`. A second run skips those paths. One run at a time. Unused objects younger than an hour are kept.
- Photos with no saved crop are shown whole (contain), with a blurred backdrop. A saved crop still wins. Only an admin can save or clear a crop.

## Security-relevant lines

Auth and role checks. The crop buttons call the server. They do not decide the role in the browser.

- `apps/web/middleware.ts` 38–74. `/members` without a session cookie redirects to `/sign-in`. `getUser()` validates the session. `/members/admin` loads `profiles.role` and redirects anyone who is not `admin` to `/members/feed`.
- `apps/web/app/api/can-crop/route.ts` 7–11. `GET` reads the session cookie and returns `{canCrop:true}` only when `profiles.role` is `admin`. Signed-out is `{canCrop:false}` with status 200. `Cache-Control: private, no-store`.
- `apps/web/lib/viewer-can-crop.ts` 4–24. Cookie to auth user to `profiles.role === 'admin'`. Any failure returns false.
- `apps/web/lib/use-can-crop.ts` 6–22. The button starts hidden and appears only after that GET returns true.
- `apps/web/app/api/pin-crop/route.ts` 31–49 and `apps/web/app/api/gallery-crop/route.ts` 31–49. No cookie or a bad session is 401. Any role other than `admin` is 403. The decision is `cropCallerStatus` in `apps/web/lib/pin-crop.ts` 183–187.
- `apps/web/app/api/admin/pin-from-gallery/route.ts` 19–24. Content-Type must be JSON (415 otherwise) and Origin must match the request host (403 otherwise). Lines 65–84: signed-out is 401, and the profile must be `role = admin` and `status = approved` (403 otherwise). Lines 101–108: the source row must be `status = approved` and a plain storage path. The route reads `gallery-public` only (line 116). Line 126 re-encodes through `lightShareJpeg` before the object is stored.
- `apps/web/app/api/admin/relocate-pin-photos/route.ts` 30–51. Signed-out is 401. The profile must be an approved admin (403). `begin_pin_relocate` false is 409.

Row level security, storage, and triggers. These are the SQL files below, applied on staging only.

- `supabase/migrations/20261205120000_members_only_pin_photos.sql` 4–20. `is_approved_member()` is security definer, `search_path = public`. Execute is revoked from `public` and granted to `authenticated` only. Lines 22–38 drop `public_read_pins_with_photos`, select is “approved members read pins”, insert requires `auth.uid() = user_id` and `is_approved_member()`, and anon select on `pins` is revoked. Lines 47–72: `protect_pin_source_columns()` nulls `source_submission_id` and `source_member_id` unless `auth.role()` is `service_role`. Lines 83–84: `pin_gallery_audit` has RLS on and no grants to anon or authenticated. Lines 86–130: `pin-photos` bucket `public = false`; public read policy dropped; member read requires `is_approved_member()`; upload also requires the first folder to be `auth.uid()`; update and delete require that same folder.
- `supabase/migrations/20261205121000_pin_source_column_grants.sql` and `20261205122000_restore_member_pin_writes.sql`. The column-only grant breaks member inserts. The next file restores table INSERT/UPDATE for `authenticated`. A column revoke does not stick: `has_column_privilege` stays true because the table grant covers every column. The trigger is the guard. Do not stop between those two files.
- `supabase/migrations/20261205130000_pin_guard_search_path_and_rate.sql` 8–23 and 25–44. Both functions are recreated security definer with `search_path = public, pg_temp`. Anon execute on `is_approved_member()` is revoked (line 22). `pin_source_guard_ready()` (lines 55–67) is true only when `protect_pin_source_columns` exists and is enabled. Lines 69–103: `pin_gallery_rate` is locked to the service role. `consume_pin_gallery_attempt` allows 10 calls per admin per 10 minutes.
- `supabase/migrations/20261205140000_pin_relocate_lock.sql` 5–17. One row, RLS on, no grants to anon or authenticated. `begin_pin_relocate` (lines 19–44) takes the row only when it is idle, finished, or older than 20 minutes. `finish_pin_relocate` (lines 46–58) closes it. Execute is service role only.
- Crop backstop, staging only, not in `supabase/migrations`. Triggers `pins_crop_admin_only` and `gallery_crop_admin_only` are enabled. The functions are not security definer and have no `search_path` setting. They raise unless `auth.role()` is `service_role` or the JWT user is an admin. The app writes crops with the service role after the route has already required an admin, so the trigger does not see the admin’s JWT. It stops a member from patching crop columns with their own JWT. The draft that created them is `supabase/proposed/NOT_APPLIED_pin_photo_crop.sql` lines 29–52 (and the gallery twin). Do not run that file on production as written. Its zoom check is the old `<= 10` check and would undo the production pin check Kyle already applied.

Share, images, and EXIF.

- `apps/web/app/api/share-image/route.ts` 18–23. The cache key is only `kind`, `id`, `variant`, and `download=1`. Other query parameters are ignored. Line 51 sets `Cache-Control: public, max-age=86400`. A replaced photo can keep serving the previous JPEG for up to a day.
- `apps/web/lib/share/load.ts` and `apps/web/lib/share/public-image.ts`. Kept from production. A share image is an approved `gallery-public` object, or the bundled marsh photo. A pin share follows `source_submission_id` to that gallery row. It does not read `photo_url`, does not fetch `pin-photos`, and does not select latitude, longitude, or user id. A gallery share requires `status = approved`. `avatar_url` is ignored. The image request sends no service-role header. The URL is checked with `URL.origin` (exact origin, public gallery prefix only) and redirects are not followed. `cancel()` is not awaited. A missing or non-public photo still returns the marsh JPEG (HTTP 200), not the private bytes.
- `apps/web/lib/share/light.ts` 29–36 and 50. Cloudflare Images pads the whole photo when there is no crop or zoom is 1 or below. Zoom above 1 covers to the saved crop. `stripJpegApp1` then drops every APP1 segment.
- `apps/web/lib/uploads.ts` 56–79 and 89–93. Member uploads of JPEG, PNG, and WebP are redrawn to a JPEG, long edge 1600, quality 0.8, with EXIF orientation baked into the pixels and no EXIF left in the file. GIF is unchanged. If `createImageBitmap` is missing or throws, the original file is kept and then rejected above 25 MB.
- `apps/web/next.config.mjs` 8–33. CSP is `Content-Security-Policy-Report-Only`, not enforced. It allows the Cloudflare analytics beacon, YouTube nocookie, and Zeffy. Lines 65–90: `next/image` may load public `gallery-public` and `avatars` on both Supabase hosts, plus Google and Facebook avatars. `pin-photos` is not a remote pattern, so the optimizer will not fetch a pin URL.
- `apps/web/lib/ask/rate-limit.ts` 1–16. The public guide chat limit is an in-memory map, 8 hits per 10 minutes per isolate. It is not a durable limit. The pin-from-gallery limit is the database function above.

## Migrations, in order

Apply on production `osiramhnynhwmlfyuqcp` only, and only when Kyle has asked. Apply 2 and 3 in the same sitting.

1. `supabase/migrations/20261205120000_members_only_pin_photos.sql`
2. `supabase/migrations/20261205121000_pin_source_column_grants.sql`
3. `supabase/migrations/20261205122000_restore_member_pin_writes.sql`
4. `supabase/migrations/20261205130000_pin_guard_search_path_and_rate.sql`
5. `supabase/migrations/20261205140000_pin_relocate_lock.sql` before anyone calls relocate
6. `supabase/migrations/20261205150000_photo_crop_zoom_bounds.sql` — not a production step. The production pin check is already `> 0 and <= 4`.
7. `supabase/migrations/20261206010000_profiles_role_status_guard.sql` — already on production as of 6 December 2026. Idempotent. Applied on staging so the projects match.
8. `supabase/migrations/20261206011000_crop_admin_insert_search_path.sql` — crop triggers also run on insert, and the functions set `search_path`. Does not change the zoom check. Apply on production. Do not use the proposed drafts.
9. `supabase/migrations/20261206012000_profiles_guard_search_path_and_status.sql` — `search_path = public, pg_temp` on `is_admin()` and `profiles_role_status_guard()`, the member update policy also requires status unchanged, and anon loses insert, update, and delete on `profiles`. The trigger stays. Idempotent. Apply on production when Kyle asks. It does not replace the guard that is already there.
10. `supabase/migrations/20261206013000_profiles_revoke_extra_grants.sql` — revoke truncate, references, and trigger on `profiles` from anon and authenticated. Idempotent.

`pins_photo_crop_zoom_min` on production pins is ALREADY APPLIED. Kyle set it on 5 December 2026 at about 5:34 PM CT to `photo_crop_zoom IS NULL OR (photo_crop_zoom > 0 AND photo_crop_zoom <= 4)`. Do not treat the pins half as pending work. The same file also replaces `gallery_submissions_photo_crop_zoom_min` with that check. Read the production gallery constraint first. If it is not already that check, applying this file is what tightens it, and the file is idempotent (drop, then add the same name). Confirm the gallery table before anyone saves a gallery zoom below 1 on production. This verification did not read the production database.

## Secrets and bindings the production worker needs

Already named in `.github/workflows/web-deploy.yml`. Confirm they exist before the merge. Do not paste the values into chat, the repo, or this file.

- GitHub secret `SUPABASE_SERVICE_ROLE_KEY` for production project `osiramhnynhwmlfyuqcp`. The workflow uploads it to worker `bayou-charity-web` before the deploy. Share, crop saves, pin-from-gallery, and relocate all fail closed without it.
- GitHub secrets `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for that same production project. `apps/web/wrangler.jsonc` also has the production URL and the publishable key in `vars`. The workflow build env should match that project, not the staging URL.
- GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- `IMAGES` binding. It is declared for the production worker at `apps/web/wrangler.jsonc` lines 18–20 and is deployed with the worker. Share resizing uses it. If the binding is missing, the share route still strips APP1 and returns the original bytes, but it does not pad or cover.
- `SENTRY_AUTH_TOKEN` is optional for the build. An empty token skips source-map upload. It is not required for the pin fix.
- On 5 December 2026 the production worker secret names were checked through the Cloudflare API. `XAI_API_KEY` is absent. Do not add it.

## Deploy order

Do this in a quiet hour. The members map is broken from the moment the new worker is live until migration 1 commits. The map query joins `profiles!pins_source_member_id_fkey`, and that relationship does not exist until migration 1. Keep that window to the one transaction below.

1. Take the full `pin-photos` bucket backup in the next section before anything else. Stop if that backup is missing. Kyle's approval of the orphan list is not required for the deploy or for the photo move. It gates only the later `{"sweep": true}` call.
2. Confirm the secrets and the `IMAGES` binding above. Do not put `XAI_API_KEY` on `bayou-charity-web`. The public guide chat stays on staging. `select public.pin_source_guard_ready();` is not required yet, because that function arrives in file 4.
3. Deploy the web release to `bayou-charity-web` before the bucket is private. Merging to `main` is that deploy: `.github/workflows/web-deploy.yml` runs on a push to `main` that touches `apps/web/**`. It type-checks, uploads `SUPABASE_SERVICE_ROLE_KEY`, then `npm run deploy --workspace=apps/web`. Signed URLs and the new share route work while `pin-photos` is still public. Making the bucket private first breaks the worker that is live today.
4. Immediately after that deploy, in the Supabase SQL editor, run one transaction: files 1, 2, 3, 4, then 5, then 7, 8, 9, and 10 (`20261206010000`, `20261206011000`, `20261206012000`, `20261206013000`). File 2 alone blocks member pin inserts until file 3 runs, which is why they cannot be separate steps. File 6 stays out of this transaction. Paste them in that order inside `begin;` … `commit;`. If anything errors, `rollback`. A rollback leaves the map broken: the new worker is live and the source-member relationship is still missing. Redeploy the previous worker before trying the transaction again. That redeploy is safe only before relocate has moved or deleted objects.
5. After the commit, `select public.pin_source_guard_ready();` must be true. As a non-admin member, an insert or update that sets `source_member_id` must store null. Anon must not be able to execute `is_approved_member()`. Then confirm the new guards, in the SQL editor:

```sql
select pg_get_expr(polwithcheck, polrelid) like '%status%' as status_in_check
from pg_policy
where polrelid = 'public.profiles'::regclass and polname = 'update own profile';

select count(*) = 0 as anon_cannot_write
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'profiles' and grantee = 'anon'
  and privilege_type in ('INSERT', 'UPDATE', 'DELETE');

select proname, proconfig
from pg_proc
where pronamespace = 'public'::regnamespace
  and proname in ('is_admin', 'profiles_role_status_guard');

select tgname, pg_get_triggerdef(oid)
from pg_trigger
where not tgisinternal
  and tgname in ('pins_crop_admin_only', 'gallery_crop_admin_only');

select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'profiles'
  and grantee in ('anon', 'authenticated')
  and privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER');
```

`status_in_check` and `anon_cannot_write` are true. Both functions show `search_path=public, pg_temp`. Each crop trigger appears once, and the definition says `BEFORE INSERT OR UPDATE`. The last query returns no rows: neither anon nor authenticated has `TRUNCATE`, `REFERENCES`, or `TRIGGER` on `public.profiles`.
6. Not a production step. `20261205150000_photo_crop_zoom_bounds.sql` is already satisfied on production: the pin check is `photo_crop_zoom IS NULL OR (photo_crop_zoom > 0 AND photo_crop_zoom <= 4)`, applied by Kyle on 5 December 2026 at about 5:34 PM CT. Do not run that file on production.
7. One approved admin, one browser tab, on `https://bayoucharity.org`. This first call does not delete unreferenced objects:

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

The response has `swept: false`. A second tab while that call is running gets 409. A later call is a no-op for pins already at `{userId}/r/{uuid}.ext`: `moved` is 0 and those rows are `skipped`. A SHA-256 mismatch deletes the new copy and stops the run with 500. It does not delete the old object for that pin.

`{"sweep": true}` is the only call that waits on Kyle. Send it only after two things are recorded: the completed full-bucket backup, and Kyle's written approval of the exact orphan list (8 paths at review time; if the query below returns a different count, stop and show him the new list). Same request, with `"sweep": true` in the body. Unreferenced objects younger than one hour are still kept. The response has `swept: true`.

## Backup, before anything is deleted

Store this off the platform. Not in the repo, not on the worker, not in the Supabase project you are about to change.

The full bucket backup below is required before the deploy and before the photo move. Sue's review counted 18 objects in the production `pin-photos` bucket. Eight of them are not referenced by a pin. A relocate with `"sweep": true` deletes unreferenced objects older than one hour, so those eight would be deleted. The deploy and the first relocate (`{}`, `swept: false`) do not need Kyle's approval of that list. `{"sweep": true}` does: it needs that completed backup and his written approval of the exact 8-path list.

1. In the Supabase SQL editor (this is not a psql `copy` command), export the pin pointers and download the result as CSV from the editor:

```sql
select id, user_id, photo_url
from public.pins
order by id;
```

2. Download every object in the production `pin-photos` bucket with the production service role. Every object, including ones no pin points at. Keep the storage path next to each file. A public URL is not a backup once the bucket is private. The Storage page in the dashboard can list the bucket; page through it until the count matches the bucket, not the pin table.

3. In the SQL editor, list the unreferenced paths and send that result to Kyle. The move can run before this approval. The sweep cannot:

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

That query is the eight paths. The number was 8 of 18 at review time. If the count has changed, stop and show Kyle the new list.

## After, on production

1. Plain GET of a previously public pin URL, with no cache-busting query. Expect 400 or 404 from the origin. A CDN entry from before the delete can still serve a cached 200 until its `max-age` (seen on staging as 3600 seconds).
2. `/_next/image?url=<that old URL>` must reject the URL.
3. Signed out, a share JPEG has no EXIF and no coordinates. The share cache ignores extra query parameters and can serve a previous JPEG for 24 hours.
4. An approved member still sees pins. A signed-out visitor does not. Fish Pics stays visible and says “Sign in as a member to see Fish Pics.”
5. A non-admin `POST /api/admin/pin-from-gallery` returns 403. Signed-out crop saves return 401. A member crop save returns 403. An admin can save a zoom below 1 and can reset it.
6. A second relocate is `moved` 0. A relocate started while one is in flight is 409.

## Rollback

Fix forward. Deploying the previous worker does not bring the old objects back, and those paths are what the previous app requests.

If a pin photo was deleted by mistake, restore that object and its `photo_url` from the off-platform backup. Do not make `pin-photos` public again to undo the relocate. That brings the coordinate leak back and does not recreate deleted files.

Leave `source_submission_id`, `source_member_id`, `protect_pin_source_columns()`, `pin_gallery_audit`, `pin_gallery_rate`, and `pin_relocate_lock` in place. Also leave `trg_profiles_role_status_guard`, `pins_crop_admin_only`, `gallery_crop_admin_only`, and the `update own profile` policy. Dropping any of those reopens the hole it closes.

## Left unchanged on purpose

- The public `avatars` bucket.
- Anonymous read of approved profile fields.
- Pending members can still submit gallery photos. Pin-from-gallery refuses a pending row. The share loader does not fetch a pending object; it serves the marsh photo. The gallery insert policy does not require `status = approved`.
- Host checks use the `Host` header only. They do not read `x-forwarded-host`. Noindex still treats any `*.workers.dev` host as staging, including `bayou-charity-web.bayoucharity.workers.dev`. `/almanac/ask` and `/api/ask` allow only `bayou-charity-web-staging.bayoucharity.workers.dev`.
- `handle_new_user()` still hardcodes `ericgray928@gmail.com` and `kyle.rockefeller@bayoucharity.org` as admin on signup. That was not changed.
- `XAI_API_KEY` stays off the production worker.
- Cloudflare Web Analytics stays in the report-only policy, and `/volunteer` is still not excluded from the beacon.
- HSTS was not added. The CSP is report-only.
