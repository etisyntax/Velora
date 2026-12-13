-- =========================================
-- VELORA database, part 6: checkout
-- The database does all the money and stock maths, so nobody can
-- change a price or skip a stock check from the browser.
-- =========================================

-- Give back stock held by orders that were never paid (after 30 minutes)
create or replace function public.release_stale_orders()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o record;
begin
  for o in
    select id from public.orders
    where payment_status = 'pending' and created_at < now() - interval '30 minutes'
    for update skip locked
  loop
    update public.product_variants v
    set stock = v.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = o.id and oi.variant_id = v.id;

    update public.orders set payment_status = 'failed', status = 'cancelled' where id = o.id;
  end loop;
end;
$$;

-- Create an order: checks every price and stock level, applies the
-- promo code, works out delivery, then holds the stock while the
-- customer pays. Locking the rows means two people can never buy
-- the last item at the same moment.
create or replace function public.place_order(
  p_items jsonb,
  p_shipping jsonb,
  p_delivery text,
  p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  line record;
  wanted int;
  found_count int := 0;
  subtotal numeric := 0;
  discount numeric := 0;
  shipping numeric := 0;
  free_ship boolean := false;
  d jsonb;
  ord public.orders;
begin
  if uid is null then
    raise exception 'Please sign in to check out';
  end if;
  if p_delivery not in ('standard', 'express') then
    raise exception 'Please choose a delivery method';
  end if;
  if coalesce(jsonb_array_length(p_items), 0) = 0 then
    raise exception 'Your bag is empty';
  end if;
  if coalesce(trim(p_shipping->>'name'), '') = ''
     or coalesce(trim(p_shipping->>'phone'), '') = ''
     or coalesce(trim(p_shipping->>'address'), '') = ''
     or coalesce(trim(p_shipping->>'city'), '') = ''
     or coalesce(trim(p_shipping->>'state'), '') = '' then
    raise exception 'Please fill in all delivery details';
  end if;

  perform public.release_stale_orders();

  select count(distinct (e->>'variant_id')::uuid) into wanted from jsonb_array_elements(p_items) e;

  -- Lock each variant and check price, availability and stock
  for line in
    select pv.id, pv.stock, pv.colour, pv.size, p.name, p.price, p.status, x.qty
    from (
      select (e->>'variant_id')::uuid as vid, sum((e->>'quantity')::int) as qty
      from jsonb_array_elements(p_items) e
      group by 1
    ) x
    join public.product_variants pv on pv.id = x.vid
    join public.products p on p.id = pv.product_id
    order by pv.id
    for update of pv
  loop
    found_count := found_count + 1;
    if line.status <> 'active' then
      raise exception '% is no longer available', line.name;
    end if;
    if line.qty < 1 then
      raise exception 'Invalid quantity for %', line.name;
    end if;
    if line.stock < line.qty then
      raise exception 'Only % left of % in % %', line.stock, line.name, line.colour, line.size;
    end if;
    subtotal := subtotal + line.price * line.qty;
  end loop;

  if found_count <> wanted then
    raise exception 'Some items in your bag are no longer available';
  end if;

  if coalesce(trim(p_code), '') <> '' then
    d := public.check_discount(p_code, subtotal);
    if not (d->>'valid')::boolean then
      raise exception '%', d->>'message';
    end if;
    discount := (d->>'discount_amount')::numeric;
    free_ship := (d->>'free_shipping')::boolean;
  end if;

  shipping := case
    when p_delivery = 'express' then 5000
    when free_ship or subtotal >= 100000 then 0
    else 3500
  end;

  insert into public.orders (
    user_id, subtotal, discount_amount, shipping_fee, total, discount_code,
    email, shipping_name, shipping_phone, shipping_address, shipping_city, shipping_state,
    delivery_method, paystack_reference
  )
  values (
    uid, subtotal, discount, shipping, greatest(subtotal - discount, 0) + shipping,
    case when coalesce(trim(p_code), '') <> '' then upper(trim(p_code)) end,
    coalesce(nullif(trim(p_shipping->>'email'), ''), (select email from auth.users where id = uid)),
    trim(p_shipping->>'name'), trim(p_shipping->>'phone'), trim(p_shipping->>'address'),
    trim(p_shipping->>'city'), trim(p_shipping->>'state'),
    p_delivery,
    'VLR' || replace(gen_random_uuid()::text, '-', '')
  )
  returning * into ord;

  insert into public.order_items (order_id, product_id, variant_id, product_name, colour, size, unit_price, quantity)
  select ord.id, p.id, pv.id, p.name, pv.colour, pv.size, p.price, x.qty
  from (
    select (e->>'variant_id')::uuid as vid, sum((e->>'quantity')::int) as qty
    from jsonb_array_elements(p_items) e
    group by 1
  ) x
  join public.product_variants pv on pv.id = x.vid
  join public.products p on p.id = pv.product_id;

  -- Hold the stock while the customer pays
  update public.product_variants pv
  set stock = pv.stock - x.qty
  from (
    select (e->>'variant_id')::uuid as vid, sum((e->>'quantity')::int) as qty
    from jsonb_array_elements(p_items) e
    group by 1
  ) x
  where pv.id = x.vid;

  return jsonb_build_object(
    'id', ord.id,
    'order_number', ord.order_number,
    'reference', ord.paystack_reference,
    'total', ord.total,
    'email', ord.email
  );
end;
$$;

-- Customer closed the payment window: give the stock back
create or replace function public.cancel_pending_order(p_order uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.product_variants v
  set stock = v.stock + oi.quantity
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  where oi.order_id = p_order
    and oi.variant_id = v.id
    and o.user_id = auth.uid()
    and o.payment_status = 'pending';

  update public.orders
  set payment_status = 'failed', status = 'cancelled'
  where id = p_order and user_id = auth.uid() and payment_status = 'pending';
end;
$$;

-- Called only by the verify-payment server function after Paystack
-- confirms the money arrived. Shoppers cannot call this.
create or replace function public.mark_order_paid(p_reference text, p_amount_kobo bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where paystack_reference = p_reference for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', 'Order not found');
  end if;
  if o.payment_status = 'paid' then
    return jsonb_build_object('ok', true, 'id', o.id, 'order_number', o.order_number);
  end if;
  if o.payment_status <> 'pending' then
    return jsonb_build_object('ok', false, 'message', 'This order expired before payment finished. Please contact us.');
  end if;
  if p_amount_kobo < round(o.total * 100) then
    return jsonb_build_object('ok', false, 'message', 'The amount paid does not match the order');
  end if;

  update public.orders set payment_status = 'paid' where id = o.id;
  if o.discount_code is not null then
    update public.discount_codes set used_count = used_count + 1 where code = o.discount_code;
  end if;

  return jsonb_build_object('ok', true, 'id', o.id, 'order_number', o.order_number);
end;
$$;

-- Who may call what
revoke execute on function public.release_stale_orders() from public, anon, authenticated;
revoke execute on function public.place_order(jsonb, jsonb, text, text) from public, anon;
revoke execute on function public.cancel_pending_order(uuid) from public, anon;
revoke execute on function public.mark_order_paid(text, bigint) from public, anon, authenticated;
grant execute on function public.place_order(jsonb, jsonb, text, text) to authenticated;
grant execute on function public.cancel_pending_order(uuid) to authenticated;
grant execute on function public.mark_order_paid(text, bigint) to service_role;
