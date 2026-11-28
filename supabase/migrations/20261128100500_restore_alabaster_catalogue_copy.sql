-- Restore the catalogue copy where test text was saved on the published listing.
update public.products
set name = case when name = 'Fatima noob' then 'Alabaster Aura' else name end,
    descriptor = case when descriptor = 'testing testing' then 'Short square · Sheer pearl' else descriptor end
where slug = 'alabaster-aura'
  and (name = 'Fatima noob' or descriptor = 'testing testing');
