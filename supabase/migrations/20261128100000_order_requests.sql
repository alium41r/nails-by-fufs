alter table public.orders
  add column customer_name text,
  add column customer_email text,
  add column customer_phone text,
  add column shipping_country text,
  add column shipping_address text,
  add column shipping_address_line_2 text,
  add column shipping_city text,
  add column shipping_region text,
  add column shipping_postal_code text,
  add column customer_note text,
  add column admin_note text,
  add column status_updated_at timestamptz,
  add column revision integer not null default 0,
  alter column total_minor drop not null,
  alter column status set default 'requested',
  drop constraint orders_status_valid,
  drop constraint orders_total_equals_subtotal,
  add constraint orders_status_valid check (
    status in ('requested', 'pending_payment', 'confirmed', 'completed', 'cancelled')
  ),
  add constraint orders_total_matches_subtotal check (
    total_minor is null or total_minor = subtotal_minor
  ),
  add constraint orders_request_contact check (
    (customer_name is null and customer_email is null and customer_phone is null
      and shipping_country is null and shipping_address is null and shipping_city is null
      and status <> 'requested')
    or (
      customer_name is not null and char_length(btrim(customer_name)) between 1 and 100
      and customer_email is not null and char_length(btrim(customer_email)) between 1 and 254
      and customer_phone is not null and char_length(btrim(customer_phone)) between 1 and 24
      and shipping_country is not null and char_length(btrim(shipping_country)) between 1 and 80
      and shipping_address is not null and char_length(btrim(shipping_address)) between 1 and 150
      and shipping_city is not null and char_length(btrim(shipping_city)) between 1 and 80
    )
  ),
  add constraint orders_optional_text_length check (
    char_length(shipping_address_line_2) <= 150 and char_length(shipping_region) <= 80
    and char_length(shipping_postal_code) <= 20 and char_length(customer_note) <= 500
    and char_length(admin_note) <= 2000
  );

-- A null price requires a quote; zero is still a real catalogue price.
-- Keep the submitted price snapshots even after the studio updates order status.
alter table public.order_items
  alter column unit_price_minor drop not null,
  alter column line_total_minor drop not null,
  add constraint order_items_price_pair check (
    (unit_price_minor is null) = (line_total_minor is null)
  );

create index orders_status_created_at_idx on public.orders (status, created_at desc);

comment on column public.orders.subtotal_minor is
  'Sum of priced line snapshots when the request was placed.';
comment on column public.orders.total_minor is
  'Item total when every line has a catalogue price; null when a studio quote is needed.';
