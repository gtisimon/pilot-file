-- backup_runs
-- Why: Pilot File now has a nightly off-site backup (.github/workflows/backup.yml ->
-- Cloudflare R2 bucket pilotfile-backups), the same pattern as Flight File and the
-- CRM. The workflow records each run here so the outcome is visible from the database.
--
-- Written only by the workflow over a direct Postgres connection (session pooler,
-- postgres role). RLS is ON with NO policies, so anon/authenticated cannot read or
-- write it through the API. Add an admin-only select policy when a UI needs it.

create table if not exists public.backup_runs (
  id            uuid primary key default gen_random_uuid(),
  ran_at        timestamptz not null default now(),
  status        text not null default 'success' check (status in ('success','failed')),
  verified      boolean not null default false,
  scope         text not null default 'r2',
  db_bytes      bigint,
  storage_files integer,
  duration_s    integer,
  note          text
);

create index if not exists backup_runs_ran_at_idx on public.backup_runs (ran_at desc);

alter table public.backup_runs enable row level security;

revoke all on public.backup_runs from public, anon, authenticated;
