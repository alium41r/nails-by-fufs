-- Starter prices for the original catalogue, in Pakistani paisa.
-- Preserve existing prices and rows whose catalogue identity has changed.
update public.products p
set price_minor = defaults.price_minor, currency = 'PKR'
from (
  values
    ('glazed-truffle', 'Glazed Truffle', 'core-edit', 240000),
    ('alabaster-aura', 'Alabaster Aura', 'core-edit', 210000),
    ('smoked-quartz', 'Smoked Quartz', 'season-01', 390000),
    ('raw-terracotta', 'Raw Terracotta', 'raw-earth', 190000),
    ('cherry-glaze', 'Cherry Glaze', 'season-01', 280000),
    ('blush-chrome', 'Blush Chrome', 'core-edit', 320000),
    ('espresso-french', 'Espresso French', 'core-edit', 260000),
    ('opaline-petal', 'Opaline Petal', 'season-01', 420000)
) as defaults(slug, name, collection_slug, price_minor)
join public.collections c on c.slug = defaults.collection_slug
where p.slug = defaults.slug
  and p.name = defaults.name
  and p.collection_id = c.id
  and p.archived_at is null
  and p.price_minor is null
  and p.currency is null;
