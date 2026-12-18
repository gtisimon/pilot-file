-- 20261217123000_enquiries_to_crm
-- Simon: "the new enquiries etc will sync to the pipeline". The site's Hire form
-- (staff_requests) is pushed to the CRM's pilotfile-bridge (action 'enquiry'),
-- which makes a lead + a deal in the matching Pilot File pipeline:
--   'Pilots / staff' -> Employer Staffing, 'Training for our staff' -> Corporate & Group
--   Training, 'Drone job or service' -> Drone Jobs & Services. Status changes made in
--   Admin (in progress / quoted / won / closed) move the deal forward too.
-- Same outbox and retries as 20261217120000; outbox.kind says what the row carries.

alter table integration.outbox add column if not exists kind text not null default 'booking'
  check (kind in ('booking', 'enquiry'));
alter table integration.outbox alter column booking_id drop not null;
alter table integration.outbox add column if not exists record_id uuid;

create or replace function integration.enquiry_payload(p_id uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('action', 'enquiry', 'request', jsonb_build_object(
    'id', r.id, 'request_type', r.request_type, 'company', r.company, 'contact_name', r.contact_name,
    'email', r.email, 'phone', r.phone, 'location', r.location, 'start_date', r.start_date,
    'duration', r.duration, 'people_needed', r.people_needed, 'details', r.details,
    'status', r.status, 'created_at', r.created_at))
  from staff_requests r where r.id = p_id
$$;

create or replace function integration.send_enquiry(p_id uuid, p_attempts int default 1)
returns void language plpgsql security definer set search_path to 'public' as $$
declare cfg integration.config; v_req bigint;
begin
  select * into cfg from integration.config where id = 1;
  if cfg is null or not cfg.enabled then return; end if;
  if not exists (select 1 from staff_requests where id = p_id and created_at >= cfg.sync_from) then return; end if;
  v_req := net.http_post(url := cfg.crm_url, body := integration.enquiry_payload(p_id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-pilotfile-secret', cfg.secret),
    timeout_milliseconds := 20000);
  insert into integration.outbox (kind, record_id, target, request_id, attempts) values ('enquiry', p_id, 'crm', v_req, p_attempts);
end $$;

create or replace function integration.tg_enquiry() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  perform integration.send_enquiry(new.id);
  return null;
end $$;

drop trigger if exists staff_requests_sync_out on public.staff_requests;
create trigger staff_requests_sync_out after insert or update of status, request_type, company, contact_name, email,
  phone, location, start_date, duration, people_needed, details on public.staff_requests
  for each row execute function integration.tg_enquiry();

-- retries: re-send the right kind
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
      if o.kind = 'booking' and o.target = 'af' and v_body #>> '{invoice,number}' is not null then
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
    if exists (select 1 from integration.outbox x where x.kind = o.kind and x.target = o.target and x.id > o.id
               and coalesce(x.booking_id, x.record_id) = coalesce(o.booking_id, o.record_id)) then
      update integration.outbox set status = 'failed', done_at = now(), error = coalesce(error, '') || ' (superseded)' where id = o.id;
    elsif o.attempts >= 5 then
      update integration.outbox set status = 'failed', done_at = now() where id = o.id;
      v_fail := v_fail + 1;
    else
      update integration.outbox set status = 'failed', done_at = now(), error = coalesce(error, '') || ' (retried)' where id = o.id;
      if o.kind = 'enquiry' then perform integration.send_enquiry(o.record_id, o.attempts + 1);
      else perform integration.send(o.booking_id, o.target, o.attempts + 1); end if;
      v_retry := v_retry + 1;
    end if;
  end loop;
  return jsonb_build_object('ok', v_ok, 'retried', v_retry, 'failed', v_fail);
end $$;

revoke all on all functions in schema integration from public, anon, authenticated;
