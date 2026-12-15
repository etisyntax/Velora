-- VELORA part 8, file 5 of 5: 21 products. Safe to run more than once.
insert into public.products (name, slug, description, category_id, gender, price, compare_at_price, status, is_new, is_featured)
select x.name, x.slug, case c.slug when 'outerwear' then 'Cut to layer over everything, with a clean shoulder and a soft half lining.' when 'knitwear' then 'Soft, warm and made to be worn on repeat. Relaxed through the body.' when 'shirts-and-tops' then 'An everyday staple in a fabric that feels good from the first wear.' when 'trousers' then 'A considered fit with real pockets and room to move.' when 'dresses' then 'Easy to wear, with a fall that moves with you. Fully lined where it matters.' when 'footwear' then 'Made with a cushioned insole and a sole built to last.' when 'accessories' then 'Small details, well made. The piece that finishes the look.' end, c.id, x.gender, x.price::numeric, x.compare::numeric, 'active', x.is_new, x.is_featured
from (values
('Olive suede trainer','olive-suede-trainer','footwear','men',62000,null,false,false),
('Leather cross strap sandal','leather-cross-strap-sandal','footwear','men',36000,null,false,false),
('Grey buckle satchel','grey-buckle-satchel','accessories','women',92000,null,false,false),
('Red leather backpack','red-leather-backpack','accessories','women',88000,null,true,false),
('Soft leather tote','soft-leather-tote','accessories','women',84000,null,true,true),
('Black leather shoulder bag','black-leather-shoulder-bag','accessories','women',79000,null,false,false),
('Leather weekender','leather-weekender','accessories','unisex',145000,null,false,true),
('Brown leather crossbody','brown-leather-crossbody','accessories','unisex',58000,null,false,false),
('Brown leather satchel','brown-leather-satchel','accessories','men',98000,null,false,false),
('Black leather tote','black-leather-tote','accessories','women',86000,null,false,false),
('Canvas market tote','canvas-market-tote','accessories','unisex',14000,null,false,false),
('Brown leather backpack','brown-leather-backpack','accessories','men',95000,null,false,false),
('Black leather backpack','black-leather-backpack','accessories','unisex',92000,null,false,false),
('Chronograph leather watch','chronograph-leather-watch','accessories','men',165000,null,false,true),
('Silver dial watch','silver-dial-watch','accessories','unisex',120000,null,true,false),
('Black dial watch','black-dial-watch','accessories','men',128000,150000,false,false),
('Grey wool cap','grey-wool-cap','accessories','unisex',14000,null,false,false),
('White cotton cap','white-cotton-cap','accessories','unisex',12000,null,false,false),
('Brown wool fedora','brown-wool-fedora','accessories','unisex',34000,null,true,false),
('Rib knit beanie','rib-knit-beanie','accessories','unisex',12000,null,false,false),
('Black acetate sunglasses','black-acetate-sunglasses','accessories','women',36000,null,false,false)
) as x(name, slug, cat, gender, price, compare, is_new, is_featured)
join public.categories c on c.slug = x.cat
on conflict (slug) do nothing;

insert into public.product_variants (product_id, colour, colour_hex, size, stock)
select p.id, v.colour, v.hex, v.size, v.stock
from public.products p join (values
('olive-suede-trainer','Olive','#5A6340','40',0),
('olive-suede-trainer','Olive','#5A6340','41',12),
('olive-suede-trainer','Olive','#5A6340','42',4),
('olive-suede-trainer','Olive','#5A6340','43',8),
('olive-suede-trainer','Olive','#5A6340','44',8),
('olive-suede-trainer','Olive','#5A6340','45',0),
('leather-cross-strap-sandal','Brown','#6B4226','40',0),
('leather-cross-strap-sandal','Brown','#6B4226','41',0),
('leather-cross-strap-sandal','Brown','#6B4226','42',3),
('leather-cross-strap-sandal','Brown','#6B4226','43',6),
('leather-cross-strap-sandal','Brown','#6B4226','44',6),
('leather-cross-strap-sandal','Brown','#6B4226','45',0),
('grey-buckle-satchel','Grey','#8A8A86','One size',3),
('red-leather-backpack','Red','#9E2A2B','One size',5),
('soft-leather-tote','Tan','#A9774A','One size',8),
('black-leather-shoulder-bag','Black','#111111','One size',8),
('leather-weekender','Black','#111111','One size',3),
('brown-leather-crossbody','Brown','#6B4226','One size',12),
('brown-leather-satchel','Brown','#6B4226','One size',5),
('black-leather-tote','Black','#111111','One size',3),
('canvas-market-tote','Natural','#E2D6BE','One size',3),
('brown-leather-backpack','Brown','#6B4226','One size',0),
('black-leather-backpack','Black','#111111','One size',0),
('chronograph-leather-watch','Silver','#C0C0C0','One size',5),
('silver-dial-watch','Silver','#C0C0C0','One size',12),
('black-dial-watch','Black','#111111','One size',12),
('grey-wool-cap','Grey','#8A8A86','One size',3),
('white-cotton-cap','White','#F4F1EA','One size',12),
('brown-wool-fedora','Brown','#6B4A33','One size',0),
('rib-knit-beanie','Mixed','#8C6A5A','One size',5),
('black-acetate-sunglasses','Black','#111111','One size',3)
) as v(slug, colour, hex, size, stock) on v.slug = p.slug
on conflict (product_id, colour, size) do nothing;

insert into public.product_images (product_id, url, sort_order)
select p.id, 'https://images.unsplash.com/photo-' || i.photo || '?auto=format&fit=crop&w=1000&q=75', i.pos
from public.products p join (values
('olive-suede-trainer','1539185441755-769473a23570',0),
('leather-cross-strap-sandal','1585120824848-8a5cd41493d2',0),
('grey-buckle-satchel','1605733513597-a8f8341084e6',0),
('red-leather-backpack','1622560480654-d96214fdc887',0),
('soft-leather-tote','1760624294582-5341f33f9fa4',0),
('black-leather-shoulder-bag','1705909237050-7a7625b47fac',0),
('leather-weekender','1758542988969-39a10168b2ce',0),
('brown-leather-crossbody','1575032617751-6ddec2089882',0),
('brown-leather-crossbody','1600857062241-98e5dba7f214',1),
('brown-leather-satchel','1473188588951-666fce8e7c68',0),
('black-leather-tote','1578237493287-8d4d2b03591a',0),
('canvas-market-tote','1544816155-12df9643f363',0),
('brown-leather-backpack','1622560480605-d83c853bc5c3',0),
('black-leather-backpack','1680039211156-66c721b87625',0),
('chronograph-leather-watch','1524805444758-089113d48a6d',0),
('silver-dial-watch','1620625515032-6ed0c1790c75',0),
('black-dial-watch','1612817159949-195b6eb9e31a',0),
('grey-wool-cap','1521369909029-2afed882baee',0),
('white-cotton-cap','1588850561407-ed78c282e89b',0),
('brown-wool-fedora','1595642527925-4d41cb781653',0),
('rib-knit-beanie','1576871337632-b9aef4c17ab9',0),
('black-acetate-sunglasses','1492707892479-7bc8d5a4ee93',0)
) as i(slug, photo, pos) on i.slug = p.slug
where not exists (select 1 from public.product_images x where x.product_id = p.id and x.sort_order = i.pos);
