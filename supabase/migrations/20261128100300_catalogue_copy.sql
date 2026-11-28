-- Improve the seeded catalogue copy while preserving individual merchant edits.

update public.collections as entry
set subtitle = case when entry.subtitle = copy.old_summary then copy.new_summary else entry.subtitle end,
    description = case when entry.description = copy.old_description then copy.new_description else entry.description end
from (values
  ('core-edit', 'Everyday Neutrals & Sheer Finishes', 'Everyday neutrals', 'A timeless series of understated glazed tones, milky neutrals, and delicate pearl sheers designed for seamless daily wear.', 'Soft gloss, milky whites and sheer pinks for everyday wear.'),
  ('season-01', 'Deep Wine Hues & Tactile Finishes', 'Deep reds and velvet finishes', 'Rich burgundy palettes, chrome accents, and romantic studio designs inspired by Fatima''s signature nail art.', 'Burgundy gloss, smoky velvet and soft pink nail art.'),
  ('raw-earth', 'Warm Terracotta & Grounded Matte', 'Warm tones and matte finishes', 'Warm clay tones, satin textures, and sculpted organic shapes designed for relaxed warmth and tactile comfort.', 'Clay tones and soft matte finishes.')
) as copy(slug, old_summary, new_summary, old_description, new_description)
where entry.slug = copy.slug
  and (entry.subtitle = copy.old_summary or entry.description = copy.old_description);

update public.products as entry
set descriptor = case when entry.descriptor = copy.old_summary then copy.new_summary else entry.descriptor end,
    description = case when entry.description = copy.old_description then copy.new_description else entry.description end
from (values
  ('glazed-truffle', 'Almond • Soft Gloss Finish', 'Almond · Soft gloss', 'A rich, creamy taupe glaze with a soft reflective finish. Designed for understated elegance and versatile everyday wear.', 'A creamy taupe glaze with a soft shine.'),
  ('alabaster-aura', 'Short Square • Sheer Pearl', 'Short square · Sheer pearl', 'A delicate, translucent milky base infused with micro-pearl iridescence. Subtle, clean, and effortlessly polished.', 'Milky white with a sheer pearl sheen.'),
  ('smoked-quartz', 'Stiletto • Velvet Texture', 'Stiletto · Velvet', 'A deep smoky charcoal-plum base with tactile velvet magnetic dimension. Dramatic, moody, and sculpted.', 'A smoky plum set with a velvet effect that shifts in the light.'),
  ('raw-terracotta', 'Oval • Warm Matte', 'Oval · Matte', 'Warm sun-baked clay tones with a velvety smooth matte seal. Grounded, organic, and beautifully modern.', 'Warm terracotta with a smooth matte finish.'),
  ('cherry-glaze', 'Almond • Deep Wine Gloss', 'Almond · Glossy burgundy', 'A deep, romantic black-cherry syrup wash with a mirror-glass topcoat. Inspired by Fatima''s signature studio nail art.', 'Deep black-cherry colour with a glossy finish.'),
  ('blush-chrome', 'Short Almond • Mirror Chrome', 'Short almond · Pink chrome', 'A soft baby pink base glazed with ultra-fine rose chrome powder. Luminous, playful, and chic in every light.', 'Soft pink with a reflective rose chrome finish.'),
  ('espresso-french', 'Short Square • Micro-French', 'Short square · Fine French tips', 'A sheer nude base framed by an ultra-thin deep espresso smile line. A contemporary, minimalist take on the classic French manicure.', 'A sheer nude base with thin espresso-brown French tips.'),
  ('opaline-petal', 'Oval • Iridescent Sheer', 'Oval · Iridescent pink', 'Subtle blush petals infused with crystalline opal shifts that catch the light with every hand movement.', 'Blush petals over a sheer, iridescent base.')
) as copy(slug, old_summary, new_summary, old_description, new_description)
where entry.slug = copy.slug
  and (entry.descriptor = copy.old_summary or entry.description = copy.old_description);
