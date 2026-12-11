-- Idempotent. Removes the table privileges anon and authenticated do not
-- need on profiles. SELECT and the member UPDATE grant stay.

revoke truncate, references, trigger on public.profiles from anon, authenticated;
