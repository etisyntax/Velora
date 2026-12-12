-- =========================================
-- VELORA database, part 2: sample data
-- =========================================
insert into public.categories (name, slug, sort_order) values
  ('Outerwear','outerwear',1),
  ('Knitwear','knitwear',2),
  ('Shirts and tops','shirts-and-tops',3),
  ('Trousers','trousers',4),
  ('Dresses','dresses',5),
  ('Footwear','footwear',6),
  ('Accessories','accessories',7);

insert into public.products
  (name, slug, description, category_id, gender, price, compare_at_price, status, is_new, is_featured)
values
  ('Chunky rib cardigan', 'chunky-rib-cardigan',
   'A heavyweight cardigan in a deep rib, cut slightly oversized with dropped shoulders and horn effect buttons.',
   (select id from public.categories where slug = 'knitwear'), 'women', 58000, null, 'active', true, false),
  ('Leather court loafer', 'leather-court-loafer',
   'Polished leather loafers with a low stacked heel and a cushioned insole.',
   (select id from public.categories where slug = 'footwear'), 'women', 94000, null, 'active', true, true),
  ('Boxy wool overshirt', 'boxy-wool-overshirt',
   'A wool blend overshirt with a boxy cut, two chest pockets and a soft brushed finish.',
   (select id from public.categories where slug = 'outerwear'), 'men', 68000, null, 'active', true, true),
  ('Merino crew jumper', 'merino-crew-jumper',
   'Fine merino wool in a classic crew neck. Light enough to layer, warm enough to wear alone.',
   (select id from public.categories where slug = 'knitwear'), 'unisex', 34500, 46000, 'active', false, false);

insert into public.product_variants (product_id, colour, colour_hex, size, stock)
select p.id, v.colour, v.hex, v.size, v.stock
from public.products p
join (values
  ('chunky-rib-cardigan','Black','#111111','XS',0),
  ('chunky-rib-cardigan','Black','#111111','S',4),
  ('chunky-rib-cardigan','Black','#111111','M',12),
  ('chunky-rib-cardigan','Black','#111111','L',2),
  ('chunky-rib-cardigan','Black','#111111','XL',0),
  ('chunky-rib-cardigan','Camel','#B08A5E','XS',3),
  ('chunky-rib-cardigan','Camel','#B08A5E','S',0),
  ('chunky-rib-cardigan','Camel','#B08A5E','M',6),
  ('chunky-rib-cardigan','Camel','#B08A5E','L',8),
  ('chunky-rib-cardigan','Camel','#B08A5E','XL',1),
  ('chunky-rib-cardigan','Oxblood','#6B1F24','XS',0),
  ('chunky-rib-cardigan','Oxblood','#6B1F24','S',0),
  ('chunky-rib-cardigan','Oxblood','#6B1F24','M',2),
  ('chunky-rib-cardigan','Oxblood','#6B1F24','L',0),
  ('chunky-rib-cardigan','Oxblood','#6B1F24','XL',0),
  ('leather-court-loafer','Black','#111111','38',3),
  ('leather-court-loafer','Black','#111111','39',4),
  ('leather-court-loafer','Black','#111111','40',2),
  ('leather-court-loafer','Black','#111111','41',5),
  ('leather-court-loafer','Black','#111111','42',1),
  ('leather-court-loafer','Oxblood','#6B1F24','38',2),
  ('leather-court-loafer','Oxblood','#6B1F24','39',0),
  ('leather-court-loafer','Oxblood','#6B1F24','40',3),
  ('leather-court-loafer','Oxblood','#6B1F24','41',1),
  ('leather-court-loafer','Oxblood','#6B1F24','42',0),
  ('boxy-wool-overshirt','Charcoal','#3A3A3A','S',6),
  ('boxy-wool-overshirt','Charcoal','#3A3A3A','M',10),
  ('boxy-wool-overshirt','Charcoal','#3A3A3A','L',8),
  ('boxy-wool-overshirt','Charcoal','#3A3A3A','XL',4),
  ('boxy-wool-overshirt','Olive','#5D5F3E','S',5),
  ('boxy-wool-overshirt','Olive','#5D5F3E','M',7),
  ('boxy-wool-overshirt','Olive','#5D5F3E','L',0),
  ('boxy-wool-overshirt','Olive','#5D5F3E','XL',3),
  ('merino-crew-jumper','Navy','#1F2A44','S',8),
  ('merino-crew-jumper','Navy','#1F2A44','M',12),
  ('merino-crew-jumper','Navy','#1F2A44','L',6),
  ('merino-crew-jumper','Black','#111111','S',5),
  ('merino-crew-jumper','Black','#111111','M',0),
  ('merino-crew-jumper','Black','#111111','L',9)
) as v(slug, colour, hex, size, stock) on v.slug = p.slug;

insert into public.discount_codes (code, type, value, first_order_only)
values ('VELORA10', 'percent', 10, true);

insert into public.site_settings (key, value) values
  ('promo_strip', '{"enabled": true, "message": "First order? Take 10% off.", "code": "VELORA10"}');
