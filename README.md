# Nails by Fufs

The storefront and studio dashboard for Nails by Fufs, a handmade press-on nail
studio in Lahore. Next.js 16 (App Router) · React 19 · Tailwind v4 · Prisma 7 ·
Supabase (Postgres, Auth, Storage). Prices are PKR only.

## What customers can do

| Page | What it's for |
| --- | --- |
| `/shop`, `/collections`, `/product/[slug]` | Browse ready-to-wear sets, filter, add to bag |
| `/size-guide` — **Fit Finder** | Measure nails on screen (calibrated with any bank card / CNIC) or by tape; the size is remembered and pre-selected on every set, and travels with the order |
| `/cart`, `/checkout` | Short checkout (name, WhatsApp, email, city, address). Details are remembered for next time. Payment is arranged after the studio confirms |
| `/custom` | Three-step custom set request with inspiration photos |
| `/book-appointment` — **Live booking calendar** | Pick a real open time from the studio's opening hours |
| `/track` — **Order & request tracker** | Every order, custom request and booking from this device, plus lookup by reference + phone/email. Private links: `/track/{order\|custom\|booking}/{token}` |
| `/faq`, `/how-it-works`, `/about`, `/contact`, policies | Help hub with search; WhatsApp is the main contact |

Every form ends on the same confirmation: a reference, a one-tap **WhatsApp**
message to the studio with the details already written, and a tracking link.

## What the studio (admin) can do — `/admin`

- **Today** — everything waiting for a reply (new orders, custom requests,
  booking requests) with one-tap Confirm / Decline and ready-written WhatsApp
  replies; today's and upcoming appointments; orders being made and sent; a
  "this month" snapshot.
- **Orders** — one big next-step button through
  `New → Confirmed → Being made → Shipped (courier + tracking no.) → Delivered`,
  the customer's per-finger fit, and message templates for every step.
- **Custom requests**, **Bookings** (agenda + **Opening hours** editor at
  `/admin/appointments/availability`), **Products** (one-screen "Add a set",
  one-form edit), **Website & settings** (contact, WhatsApp, Instagram, payment
  instructions, announcement bar).
- **Edit shop on the page** — `/?studio=1` turns on in-place editing of the
  storefront's words and photos.

## Running locally

```bash
npm ci
cp .env.example .env   # fill in values
npm run dev
```

Checks: `npm run typecheck`, `npm run lint`, `npm test`.

## Deploying this version

This release adds one database migration,
`supabase/migrations/20261128120000_order_fulfilment_and_fit.sql` (new order
stages `in_progress` / `shipped`, courier + tracking number, the saved fit).
It is additive and safe for the currently deployed code, but **the new code
needs it**, so apply it before deploying:

```bash
npx supabase db push
```

Then deploy as usual. See `SETUP.md` for the full environment reference.
