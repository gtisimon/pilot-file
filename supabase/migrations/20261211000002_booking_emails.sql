-- Tracks which booking emails have gone out, so retries never send twice.
alter table public.bookings add column emails_sent text[] not null default '{}';
