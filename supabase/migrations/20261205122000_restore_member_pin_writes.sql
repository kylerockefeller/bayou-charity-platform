-- Column-only grants made PostgREST return "permission denied for table pins"
-- for ordinary member inserts. Restore table INSERT/UPDATE.
--
-- A later column REVOKE does not stick. has_column_privilege stays true for
-- source_submission_id and source_member_id because the table grant covers
-- every column. protect_pin_source_columns() is the guard: it nulls those
-- fields unless the JWT role is service_role. Do not remove that trigger.

grant insert, update on table public.pins to authenticated;
revoke insert (source_submission_id, source_member_id) on public.pins from public, anon, authenticated;
revoke update (source_submission_id, source_member_id) on public.pins from public, anon, authenticated;
