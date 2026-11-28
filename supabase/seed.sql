-- B3 — Verified catalogue seed.
--
-- Single source of truth for the real catalogue content that the storefront used
-- to hold as static TypeScript (src/data/collections.ts, src/data/products.ts).
-- Supabase SQL migrations remain the only *schema* authority; this file seeds
-- data only. New products have starter prices; existing prices are preserved.
--
-- Applied by:
--   * the local stack: `supabase db reset` / `supabase start` (supabase/seed.sql)
--   * remote:          `npx supabase db query --linked -f supabase/seed.sql`
--                      (or `npm run db:seed:remote`)
--
-- SAFELY REPEATABLE: every statement is an upsert keyed on the natural key
-- (`slug`). Re-running updates the same rows in place — it never duplicates them
-- — and existing ids are preserved so nothing that references them breaks.
--
-- Deliberately NOT seeded:
--   * product_images — the project contains no image files or Storage bucket, and
--     `storage_path` is NOT NULL, so inserting rows would mean inventing image
--     metadata. The storefront renders its placeholder gallery instead.
--   * `cover_image_path` — same reason.
--   * products.featured — not set, so it stays at its default (false): the
--     storefront's "featured" ordering is driven by `tag`, not this flag.

-- ---------------------------------------------------------------------------
-- Collections (order 1..3 from the former static array)
-- ---------------------------------------------------------------------------
insert into public.collections (
  slug, title, subtitle, description, tag, featured, display_order, is_active
)
values
  (
    'core-edit',
    'The Core Edit',
    'Everyday neutrals',
    'Soft gloss, milky whites and sheer pinks for everyday wear.',
    'Core Release',
    true,
    1,
    true
  ),
  (
    'season-01',
    'Season 01 — Cherry & Velvet',
    'Deep reds and velvet finishes',
    'Burgundy gloss, smoky velvet and soft pink nail art.',
    'Seasonal Edit',
    true,
    2,
    true
  ),
  (
    'raw-earth',
    'Raw Earth Series',
    'Warm tones and matte finishes',
    'Clay tones and soft matte finishes.',
    'Studio Series',
    false,
    3,
    true
  )
on conflict (slug) do update set
  title = excluded.title,
  subtitle = excluded.subtitle,
  description = excluded.description,
  tag = excluded.tag,
  featured = excluded.featured,
  display_order = excluded.display_order,
  is_active = excluded.is_active;

-- ---------------------------------------------------------------------------
-- Products (order 1..8 from the former static array), linked by collection slug
-- ---------------------------------------------------------------------------
insert into public.products (
  collection_id, slug, name, descriptor, description, shape, default_length,
  finish, tag, display_order, is_active, price_minor, currency, included
)
select
  c.id,
  v.slug,
  v.name,
  v.descriptor,
  v.description,
  v.shape,
  v.default_length,
  v.finish,
  v.tag,
  v.display_order,
  true,
  v.price_minor,
  'PKR',
  v.included
from (
  values
    (
      'core-edit', 'glazed-truffle', 'Glazed Truffle', 'Almond · Soft gloss',
      'A creamy taupe glaze with a soft shine.',
      'Almond', 'Medium', 'Soft Gloss', 'New', 1, 240000,
      array['10 custom-fit press-on nails', 'Full prep kit (nail buffer, cuticle stick, prep wipe)', 'Adhesive tabs and salon-grade nail glue', 'Complimentary bespoke sizing card']::text[]
    ),
    (
      'core-edit', 'alabaster-aura', 'Alabaster Aura', 'Short square · Sheer pearl',
      'Milky white with a sheer pearl sheen.',
      'Short Square', 'Short', 'Sheer Pearl', 'Featured', 2, 210000,
      array['10 custom-fit press-on nails', 'Full prep kit (nail buffer, cuticle stick, prep wipe)', 'Adhesive tabs and salon-grade nail glue', 'Complimentary bespoke sizing card']::text[]
    ),
    (
      'season-01', 'smoked-quartz', 'Smoked Quartz', 'Stiletto · Velvet',
      'A smoky plum set with a velvet effect that shifts in the light.',
      'Stiletto', 'Long', 'Velvet Texture', null, 3, 390000,
      array['10 custom-fit press-on nails', 'Full prep kit (nail buffer, cuticle stick, prep wipe)', 'Adhesive tabs and salon-grade nail glue', 'Complimentary bespoke sizing card']::text[]
    ),
    (
      'raw-earth', 'raw-terracotta', 'Raw Terracotta', 'Oval · Matte',
      'Warm terracotta with a smooth matte finish.',
      'Oval', 'Medium', 'Warm Matte', null, 4, 190000,
      array['10 custom-fit press-on nails', 'Full prep kit (nail buffer, cuticle stick, prep wipe)', 'Adhesive tabs and salon-grade nail glue', 'Complimentary bespoke sizing card']::text[]
    ),
    (
      'season-01', 'cherry-glaze', 'Cherry Glaze', 'Almond · Glossy burgundy',
      'Deep black-cherry colour with a glossy finish.',
      'Almond', 'Medium', 'Deep Wine Gloss', 'Seasonal', 5, 280000,
      array['10 custom-fit press-on nails', 'Full prep kit (nail buffer, cuticle stick, prep wipe)', 'Adhesive tabs and salon-grade nail glue', 'Complimentary bespoke sizing card']::text[]
    ),
    (
      'core-edit', 'blush-chrome', 'Blush Chrome', 'Short almond · Pink chrome',
      'Soft pink with a reflective rose chrome finish.',
      'Almond', 'Short', 'Mirror Chrome', 'New', 6, 320000,
      array['10 custom-fit press-on nails', 'Full prep kit (nail buffer, cuticle stick, prep wipe)', 'Adhesive tabs and salon-grade nail glue', 'Complimentary bespoke sizing card']::text[]
    ),
    (
      'core-edit', 'espresso-french', 'Espresso French', 'Short square · Fine French tips',
      'A sheer nude base with thin espresso-brown French tips.',
      'Short Square', 'Short', 'Micro-French', null, 7, 260000,
      array['10 custom-fit press-on nails', 'Full prep kit (nail buffer, cuticle stick, prep wipe)', 'Adhesive tabs and salon-grade nail glue', 'Complimentary bespoke sizing card']::text[]
    ),
    (
      'season-01', 'opaline-petal', 'Opaline Petal', 'Oval · Iridescent pink',
      'Blush petals over a sheer, iridescent base.',
      'Oval', 'Medium', 'Iridescent Sheer', null, 8, 420000,
      array['10 custom-fit press-on nails', 'Full prep kit (nail buffer, cuticle stick, prep wipe)', 'Adhesive tabs and salon-grade nail glue', 'Complimentary bespoke sizing card']::text[]
    )
) as v (
  collection_slug, slug, name, descriptor, description, shape, default_length,
  finish, tag, display_order, price_minor, included
)
join public.collections c on c.slug = v.collection_slug
on conflict (slug) do update set
  collection_id = excluded.collection_id,
  name = excluded.name,
  descriptor = excluded.descriptor,
  description = excluded.description,
  shape = excluded.shape,
  default_length = excluded.default_length,
  finish = excluded.finish,
  tag = excluded.tag,
  display_order = excluded.display_order,
  is_active = excluded.is_active,
  included = excluded.included;

-- ---------------------------------------------------------------------------
-- Self-verifying tail: the CLI prints this result, so an apply is auditable.
-- ---------------------------------------------------------------------------
select
  (select count(*) from public.collections) as collections,
  (select count(*) from public.products) as products,
  (select count(*) from public.product_images) as product_images;
