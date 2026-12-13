-- =========================================
-- VELORA database, part 5: placeholder product photos
-- Free images from Unsplash. Replace any of them from Admin, Products.
-- The first image of each product is its cover, the second shows on hover.
-- =========================================
insert into public.product_images (product_id, url, sort_order)
select p.id, 'https://images.unsplash.com/photo-' || v.photo || '?auto=format&fit=crop&w=1200&q=75', v.sort_order
from public.products p
join (values
  ('chunky-rib-cardigan',  '1578079471680-66fdf43c87f3', 0),
  ('chunky-rib-cardigan',  '1613109041037-f5be43a28eff', 1),
  ('leather-court-loafer', '1615979474401-8a6a344de5bd', 0),
  ('leather-court-loafer', '1616406432452-07bc5938759d', 1),
  ('boxy-wool-overshirt',  '1603252109612-24fa03d145c8', 0),
  ('boxy-wool-overshirt',  '1553629842-816e52ba1f8f',    1),
  ('merino-crew-jumper',   '1610288311735-39b7facbd095', 0)
) as v(slug, photo, sort_order) on v.slug = p.slug
where not exists (select 1 from public.product_images i where i.product_id = p.id);
