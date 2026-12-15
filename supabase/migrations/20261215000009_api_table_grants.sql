-- Newer hosted Supabase projects no longer grant the API roles access to new
-- public tables automatically, so the live site got "permission denied" on
-- every table. Grant the usual table rights explicitly; row level security
-- (enabled on every table) still decides which rows each user can touch.
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
  loop
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
  end loop;
end $$;

-- TRUNCATE skips row level security, so the API roles must never have it.
revoke truncate on all tables in schema public from anon, authenticated;

-- Tables added later get the same rights (still behind RLS).
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;

grant select on public.upcoming_sessions to anon, authenticated;
revoke all on public.session_availability from anon, authenticated;
