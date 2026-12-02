-- Sales ledger: what every set actually sold for, and the website share.
--
-- ## Why a "sold for" price on each kind of request
--
-- Payment is arranged by message, not on the website, so the price a customer
-- finally pays can differ from the shop price (a discount, delivery, an extra
-- charm), and custom sets and studio bookings have no price on the website at
-- all. `sold_price_minor` records the amount actually received, in paisa like
-- every other price here. NULL means "not recorded": shop orders then fall back
-- to their order total, custom sets and bookings show as "needs a price".
--
-- ## Why two new tables
--
-- `studio_sales` holds sales made outside the website (a set sold straight from
-- an Instagram DM), so the ledger is complete. `share_payments` records each
-- time the studio paid the website's share, so "still owed" is a running
-- balance rather than something worked out by hand.
--
-- ## Why the percentage lives in its own private table
--
-- The share is a private arrangement. `site_content` is publicly readable
-- (anon SELECT policy), so it cannot hold it. `sales_settings` is a single row,
-- server-only like orders: RLS on, no policies, no client grants. The share is
-- stored in basis points (2000 = 20%) so it is an integer like every amount.
--
-- Every change is additive and idempotent: re-running the file is safe, and the
-- code currently deployed ignores the new columns and tables.

-- ---------------------------------------------------------------------------
-- "Sold for" on orders, custom requests and bookings.
-- ---------------------------------------------------------------------------
alter table public.orders add column if not exists sold_price_minor integer;
alter table public.custom_order_requests add column if not exists sold_price_minor integer;
alter table public.appointment_requests add column if not exists sold_price_minor integer;

alter table public.orders
  drop constraint if exists orders_sold_price_range,
  add constraint orders_sold_price_range check (
    sold_price_minor is null or (sold_price_minor >= 0 and sold_price_minor <= 1000000000)
  );
alter table public.custom_order_requests
  drop constraint if exists custom_order_requests_sold_price_range,
  add constraint custom_order_requests_sold_price_range check (
    sold_price_minor is null or (sold_price_minor >= 0 and sold_price_minor <= 1000000000)
  );
alter table public.appointment_requests
  drop constraint if exists appointment_requests_sold_price_range,
  add constraint appointment_requests_sold_price_range check (
    sold_price_minor is null or (sold_price_minor >= 0 and sold_price_minor <= 1000000000)
  );

-- ---------------------------------------------------------------------------
-- Sales made outside the website.
-- ---------------------------------------------------------------------------
create table if not exists public.studio_sales (
  id uuid primary key default gen_random_uuid(),
  sold_on date not null,
  description text not null,
  amount_minor integer not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint studio_sales_description_length check (char_length(description) between 1 and 200),
  constraint studio_sales_note_length check (note is null or char_length(note) <= 500),
  constraint studio_sales_amount_range check (amount_minor >= 0 and amount_minor <= 1000000000)
);

create index if not exists studio_sales_sold_on_idx on public.studio_sales (sold_on desc);

drop trigger if exists set_studio_sales_updated_at on public.studio_sales;
create trigger set_studio_sales_updated_at
  before update on public.studio_sales
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Payments of the website share.
-- ---------------------------------------------------------------------------
create table if not exists public.share_payments (
  id uuid primary key default gen_random_uuid(),
  paid_on date not null,
  amount_minor integer not null,
  note text,
  created_at timestamptz not null default now(),
  constraint share_payments_amount_range check (amount_minor > 0 and amount_minor <= 1000000000),
  constraint share_payments_note_length check (note is null or char_length(note) <= 500)
);

create index if not exists share_payments_paid_on_idx on public.share_payments (paid_on desc);

-- ---------------------------------------------------------------------------
-- The share percentage: one private row.
-- ---------------------------------------------------------------------------
create table if not exists public.sales_settings (
  id boolean primary key default true,
  share_basis_points integer not null default 2000,
  updated_at timestamptz not null default now(),
  constraint sales_settings_single_row check (id),
  constraint sales_settings_share_range check (share_basis_points >= 0 and share_basis_points <= 10000)
);

insert into public.sales_settings (id, share_basis_points)
values (true, 2000)
on conflict (id) do nothing;

drop trigger if exists set_sales_settings_updated_at on public.sales_settings;
create trigger set_sales_settings_updated_at
  before update on public.sales_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Server-only, exactly like orders: RLS on, no policies, no client grants.
-- ---------------------------------------------------------------------------
alter table public.studio_sales enable row level security;
alter table public.share_payments enable row level security;
alter table public.sales_settings enable row level security;

revoke all privileges on table public.studio_sales from anon, authenticated;
revoke all privileges on table public.share_payments from anon, authenticated;
revoke all privileges on table public.sales_settings from anon, authenticated;
