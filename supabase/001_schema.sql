-- =========================================
-- VELORA database, part 1: tables, security and storage
-- =========================================

-- Helper: keeps updated_at current on edits
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- ---------- PROFILES ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end; $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------- CATALOGUE ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order int not null default 0
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  gender text not null default 'unisex' check (gender in ('women','men','unisex')),
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price > price),
  status text not null default 'draft' check (status in ('draft','active','archived')),
  is_new boolean not null default false,
  is_featured boolean not null default false,
  low_stock_threshold int not null default 3,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger products_updated_at before update on public.products
for each row execute function public.set_updated_at();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  sort_order int not null default 0
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  colour text not null,
  colour_hex text,
  size text not null,
  stock int not null default 0 check (stock >= 0),
  sku text unique,
  unique (product_id, colour, size)
);

-- ---------- SHOPPING ----------
create table public.wishlist_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity int not null check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (user_id, variant_id)
);

create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  type text not null check (type in ('percent','fixed','free_shipping')),
  value numeric(12,2) not null default 0,
  min_order numeric(12,2) not null default 0,
  usage_limit int,
  used_count int not null default 0,
  once_per_customer boolean not null default false,
  first_order_only boolean not null default false,
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- ORDERS ----------
create type public.order_status as enum
  ('processing','confirmed','shipped','out_for_delivery','delivered','cancelled');

create sequence public.order_number_seq start 20000;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('VLR-' || nextval('public.order_number_seq')),
  user_id uuid references auth.users(id) on delete set null,
  status public.order_status not null default 'processing',
  payment_status text not null default 'pending'
    check (payment_status in ('pending','paid','failed','refunded')),
  paystack_reference text unique,
  subtotal numeric(12,2) not null,
  discount_amount numeric(12,2) not null default 0,
  shipping_fee numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  discount_code text,
  email text not null,
  shipping_name text not null,
  shipping_phone text not null,
  shipping_address text not null,
  shipping_city text not null,
  shipping_state text not null,
  delivery_method text not null default 'standard'
    check (delivery_method in ('standard','express')),
  courier text,
  tracking_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger orders_updated_at before update on public.orders
for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  colour text not null,
  size text not null,
  unit_price numeric(12,2) not null,
  quantity int not null check (quantity > 0)
);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status not null,
  note text,
  created_at timestamptz not null default now()
);

create or replace function public.log_order_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status)
    values (new.id, new.status);
  end if;
  return new;
end; $$;

create trigger orders_status_log
after insert or update of status on public.orders
for each row execute function public.log_order_status();

-- ---------- REVIEWS ----------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reviewer_name text not null,
  rating int not null check (rating between 1 and 5),
  title text,
  body text,
  variant_label text,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

-- ---------- HOMEPAGE CONTENT ----------
create table public.banners (
  id uuid primary key default gen_random_uuid(),
  kicker text,
  headline text not null,
  subtext text,
  button_text text,
  button_link text,
  image_url text,
  is_published boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- =========================================
-- ACCESS: grants plus Row Level Security
-- =========================================
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.product_images,
  public.product_variants, public.reviews, public.banners, public.site_settings
  to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage on sequence public.order_number_seq to authenticated;

revoke update on public.profiles from authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.cart_items enable row level security;
alter table public.discount_codes enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.reviews enable row level security;
alter table public.banners enable row level security;
alter table public.site_settings enable row level security;

create policy "read own profile or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "update own profile" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy "anyone reads categories" on public.categories
  for select using (true);
create policy "admin manages categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

create policy "anyone reads active products" on public.products
  for select using (status = 'active' or public.is_admin());
create policy "admin manages products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

create policy "read images of visible products" on public.product_images
  for select using (exists (select 1 from public.products p where p.id = product_id));
create policy "admin manages images" on public.product_images
  for all using (public.is_admin()) with check (public.is_admin());

create policy "read variants of visible products" on public.product_variants
  for select using (exists (select 1 from public.products p where p.id = product_id));
create policy "admin manages variants" on public.product_variants
  for all using (public.is_admin()) with check (public.is_admin());

create policy "own wishlist" on public.wishlist_items
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own cart" on public.cart_items
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "admin manages discounts" on public.discount_codes
  for all using (public.is_admin()) with check (public.is_admin());

create policy "read own orders or admin" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());
create policy "admin updates orders" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

create policy "read items of visible orders" on public.order_items
  for select using (exists (select 1 from public.orders o where o.id = order_id));
create policy "read history of visible orders" on public.order_status_history
  for select using (exists (select 1 from public.orders o where o.id = order_id));

create policy "anyone reads reviews" on public.reviews
  for select using (true);
create policy "verified buyers write reviews" on public.reviews
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where o.user_id = auth.uid()
        and o.status = 'delivered'
        and oi.product_id = reviews.product_id
    )
  );
create policy "edit own review" on public.reviews
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own review or admin" on public.reviews
  for delete using (user_id = auth.uid() or public.is_admin());

create policy "read live banners" on public.banners
  for select using (
    (is_published
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at > now()))
    or public.is_admin()
  );
create policy "admin manages banners" on public.banners
  for all using (public.is_admin()) with check (public.is_admin());

create policy "anyone reads settings" on public.site_settings
  for select using (true);
create policy "admin manages settings" on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- =========================================
-- STORAGE: product and banner images
-- =========================================
insert into storage.buckets (id, name, public)
values ('store-images', 'store-images', true)
on conflict (id) do nothing;

create policy "admin uploads store images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'store-images' and public.is_admin());
create policy "admin updates store images" on storage.objects
  for update to authenticated
  using (bucket_id = 'store-images' and public.is_admin());
create policy "admin deletes store images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'store-images' and public.is_admin());
