-- Column-only grants made PostgREST return "permission denied for table pins"
-- for ordinary member inserts. Restore table INSERT/UPDATE, keep the credit
-- columns revoked, and rely on protect_pin_source_columns() for service-role-only
-- writes of those columns.

grant insert, update on table public.pins to authenticated;
revoke insert (source_submission_id, source_member_id) on public.pins from public, anon, authenticated;
revoke update (source_submission_id, source_member_id) on public.pins from public, anon, authenticated;
