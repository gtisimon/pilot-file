-- 20261217120000_crm_accounts_sync
-- Simon (2026-12-17): "the invoices will sync to account file and the CRM will
-- track the booking and intake etc".
--
-- Every booking change (and every attendee change) is pushed, from the database,
-- to two edge functions called pilotfile-bridge:
--   Account File (wxedlgxypgjrrszqmovg) -> tax invoice in the "Pilot File" org
--     (Drone Air, VAT), posted when issued, paid when paid, voided when the hold
--     expires or the booking is cancelled. The invoice number comes back into
--     bookings.invoice_no.
--   CRM (mncapldqdbvvhfinegii) -> a card per booking on the "Pilot File bookings"
--     board (Booked / Paid / Intake complete / Attended / Certified / Cancelled).
-- Both sides are idempotent on the booking reference, so a repeat push is safe.
--
-- Transport is pg_net (async, after commit). integration.outbox records each
-- request; integration.collect() (pg_cron, every minute) reads the responses,
-- stores the invoice number and retries failures (5 tries, fresh payload).
-- Only bookings created on/after integration.config.sync_from are sent, so the
-- demo bookings never reach the books. The integration schema is not exposed
-- through the API; the shared secret lives only in integration.config.

create extension if not exists pg_net;
create extension if not exists pg_cron;

create schema if not exists integration;
revoke all on schema integration from public, anon, authenticated;

alter table public.bookings add column if not exists invoice_no text;
alter table public.bookings add column if not exists af_invoice_id uuid;

create table if not exists integration.config (
  id int primary key default 1 check (id = 1),
  af_url text not null,
  crm_url text not null,
  secret text not null,
  sync_from timestamptz not null default now(),
  enabled boolean not null default true
);

create table if not exists integration.outbox (
  id bigserial primary key,
  booking_id uuid not null,
  target text not null check (target in ('af', 'crm')),
  request_id bigint,
  attempts int not null default 1,
  status text not null default 'sent' check (status in ('sent', 'ok', 'retry', 'failed')),
  http_status int,
  response jsonb,
  error text,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists outbox_open on integration.outbox (status) where status in ('sent', 'retry');

create or replace function integration.payload(p_booking uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'action', 'booking',
    'booking', jsonb_build_object(
      'ref', b.reference, 'status', b.status, 'payment_method', b.payment_method, 'seats', b.seats,
      'amount_cents', b.amount_cents, 'contact_name', b.contact_name, 'email', b.email, 'phone', b.phone,
      'company', b.company, 'vat_number', b.vat_number, 'notes', b.notes, 'created_at', b.created_at,
      'paid_at', b.paid_at, 'hold_expires_at', b.hold_expires_at, 'paystack_reference', b.paystack_reference,
      'invoice_no', b.invoice_no),
    'course', jsonb_build_object('title', c.title, 'number', c.number, 'level', l.name, 'days', l.days),
    'session', jsonb_build_object('start_date', s.start_date, 'end_date', s.end_date, 'venue', s.venue),
    'attendees', coalesce((select jsonb_agg(jsonb_build_object('full_name', a.full_name, 'email', a.email,
                     'attended', a.attended, 'certificate_issued', a.certificate_issued) order by a.full_name)
                   from attendees a where a.booking_id = b.id), '[]'::jsonb))
  from bookings b
  left join sessions s on s.id = b.session_id
  left join course_levels l on l.id = s.level_id
  left join courses c on c.id = l.course_id
  where b.id = p_booking
$$;

create or replace function integration.send(p_booking uuid, p_target text, p_attempts int default 1)
returns void language plpgsql security definer set search_path to 'public' as $$
declare cfg integration.config; v_req bigint;
begin
  select * into cfg from integration.config where id = 1;
  if cfg is null or not cfg.enabled then return; end if;
  v_req := net.http_post(
    url := case p_target when 'af' then cfg.af_url else cfg.crm_url end,
    body := integration.payload(p_booking),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-pilotfile-secret', cfg.secret),
    timeout_milliseconds := 20000);
  insert into integration.outbox (booking_id, target, request_id, attempts) values (p_booking, p_target, v_req, p_attempts);
end $$;

create or replace function integration.push(p_booking uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_from timestamptz;
begin
  if coalesce(current_setting('integration.applying', true), '') = '1' then return; end if;
  select sync_from into v_from from integration.config where id = 1 and enabled;
  if v_from is null then return; end if;
  if not exists (select 1 from bookings where id = p_booking and created_at >= v_from) then return; end if;
  perform integration.send(p_booking, 'af');
  perform integration.send(p_booking, 'crm');
end $$;

create or replace function integration.tg_booking() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  perform integration.push(new.id);
  return null;
end $$;

create or replace function integration.tg_attendee() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  perform integration.push(coalesce(new.booking_id, old.booking_id));
  return null;
end $$;

drop trigger if exists bookings_sync_out on public.bookings;
create trigger bookings_sync_out after insert or update of status, paid_at, seats, amount_cents, contact_name, email,
  phone, company, vat_number, session_id, notes on public.bookings
  for each row execute function integration.tg_booking();

drop trigger if exists attendees_sync_out on public.attendees;
create trigger attendees_sync_out after insert or update or delete on public.attendees
  for each row execute function integration.tg_attendee();

-- Read responses, store the invoice number, retry what failed.
create or replace function integration.collect()
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o record; r record; v_ok int := 0; v_retry int := 0; v_fail int := 0; v_body jsonb;
begin
  for o in select * from integration.outbox where status = 'sent' order by id loop
    select status_code, content, error_msg, timed_out into r from net._http_response where id = o.request_id;
    if not found then
      if o.created_at < now() - interval '10 minutes' then
        update integration.outbox set status = 'retry', error = 'no response after 10 minutes' where id = o.id;
      end if;
      continue;
    end if;
    begin v_body := r.content::jsonb; exception when others then v_body := to_jsonb(left(r.content, 500)); end;
    if r.status_code between 200 and 299 then
      update integration.outbox set status = 'ok', http_status = r.status_code, response = v_body, done_at = now() where id = o.id;
      if o.target = 'af' and v_body #>> '{invoice,number}' is not null then
        perform set_config('integration.applying', '1', true);
        update bookings set invoice_no = v_body #>> '{invoice,number}', af_invoice_id = (v_body #>> '{invoice,id}')::uuid
         where id = o.booking_id and invoice_no is distinct from v_body #>> '{invoice,number}';
        perform set_config('integration.applying', '0', true);
      end if;
      v_ok := v_ok + 1;
    else
      update integration.outbox set status = 'retry', http_status = r.status_code, response = v_body,
        error = coalesce(r.error_msg, v_body ->> 'error', 'HTTP ' || r.status_code) where id = o.id;
    end if;
  end loop;

  for o in select * from integration.outbox where status = 'retry' order by id loop
    -- a later push of the same booking to the same place supersedes this one
    if exists (select 1 from integration.outbox x where x.booking_id = o.booking_id and x.target = o.target and x.id > o.id) then
      update integration.outbox set status = 'failed', done_at = now(), error = coalesce(error, '') || ' (superseded)' where id = o.id;
    elsif o.attempts >= 5 then
      update integration.outbox set status = 'failed', done_at = now() where id = o.id;
      v_fail := v_fail + 1;
    else
      update integration.outbox set status = 'failed', done_at = now(), error = coalesce(error, '') || ' (retried)' where id = o.id;
      perform integration.send(o.booking_id, o.target, o.attempts + 1);
      v_retry := v_retry + 1;
    end if;
  end loop;
  return jsonb_build_object('ok', v_ok, 'retried', v_retry, 'failed', v_fail);
end $$;

revoke all on all functions in schema integration from public, anon, authenticated;
revoke all on all tables in schema integration from public, anon, authenticated;

select cron.schedule('pilotfile-sync-collect', '* * * * *', $$select integration.collect()$$);
