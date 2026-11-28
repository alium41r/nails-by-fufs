-- A request can be closed after the appointment date. Check dates only when
-- first requested or explicitly edited, using the studio's calendar.
alter table public.appointment_requests
  drop constraint appointment_requests_preferred_date_not_past,
  drop constraint appointment_requests_alternate_date_not_past;

create function public.check_appointment_request_dates()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  studio_today date := (current_timestamp at time zone 'Asia/Karachi')::date;
  check_preferred boolean := true;
  check_alternate boolean := true;
begin
  if tg_op = 'UPDATE' then
    check_preferred := new.preferred_date is distinct from old.preferred_date;
    check_alternate := new.alternate_date is distinct from old.alternate_date;
  end if;

  if check_preferred and new.preferred_date < studio_today then
    raise exception 'Preferred appointment date has passed.' using errcode = '23514';
  end if;
  if check_alternate and new.alternate_date < studio_today then
    raise exception 'Alternate appointment date has passed.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger validate_appointment_request_dates
  before insert or update of preferred_date, alternate_date
  on public.appointment_requests
  for each row execute function public.check_appointment_request_dates();
