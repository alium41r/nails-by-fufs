-- Booking options are now "Builder gel set" and "Gel-X extensions" (plus
-- "Not sure yet"). The two retired ids stay allowed so older bookings remain valid.
alter table public.appointment_requests
  drop constraint if exists appointment_requests_service_type_valid;

alter table public.appointment_requests
  add constraint appointment_requests_service_type_valid check (
    service_type in ('builder_gel', 'gel_x', 'undecided', 'fufs_set', 'own_set')
  );
