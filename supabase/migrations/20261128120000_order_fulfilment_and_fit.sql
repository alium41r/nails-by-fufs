-- Order fulfilment stages, courier tracking and the customer's saved fit.
--
-- ## Why two new statuses
--
-- A press-on set is made by hand after it is ordered, so "confirmed" and
-- "completed" left the longest part of the order — making it and posting it —
-- invisible to both sides. The studio now moves an order through
--
--   requested → confirmed → in_progress ("Being made") → shipped → completed
--
-- and the customer sees the same steps on the tracking page. `pending_payment`
-- stays legal for rows that already hold it.
--
-- ## Why courier fields live on the order
--
-- One order ships as one parcel. `courier_name` + `tracking_number` are shown on
-- the customer's tracking page once the order is shipped; `shipped_at` records
-- when it left the studio.
--
-- ## Why the fit profile is jsonb
--
-- It is a small snapshot written once at checkout: the customer's measured nail
-- widths in millimetres (thumb → pinky) and the size the Fit Finder recommended.
-- It is only ever displayed, never queried, and its shape is validated in
-- application code (src/lib/fit-profile.ts) before it is written. The CHECK
-- bounds its size so the column cannot be used to store anything large.
--
-- Every change is additive: existing rows and the code currently deployed are
-- unaffected. The statements are idempotent, so re-running the file is safe.

alter table public.orders
  add column if not exists fit_profile jsonb,
  add column if not exists courier_name text,
  add column if not exists tracking_number text,
  add column if not exists shipped_at timestamptz;

alter table public.orders
  drop constraint if exists orders_status_valid,
  drop constraint if exists orders_fit_profile_shape,
  drop constraint if exists orders_courier_text_length,
  add constraint orders_status_valid check (
    status in ('requested', 'pending_payment', 'confirmed', 'in_progress', 'shipped', 'completed', 'cancelled')
  ),
  add constraint orders_fit_profile_shape check (
    fit_profile is null
    or (jsonb_typeof(fit_profile) = 'object' and pg_column_size(fit_profile) <= 2048)
  ),
  add constraint orders_courier_text_length check (
    (courier_name is null or char_length(courier_name) <= 60)
    and (tracking_number is null or char_length(tracking_number) <= 80)
  );
