-- =========================================
-- VELORA database, part 3: promo code check
-- Discount codes are private (admins only), so shoppers check a code
-- through this function. It runs with owner rights, reads only the one
-- code asked for, and returns only what the bag needs.
-- =========================================
create or replace function public.check_discount(p_code text, p_subtotal numeric)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  d public.discount_codes;
  amount numeric := 0;
begin
  select * into d from public.discount_codes c where c.code = upper(trim(p_code));

  if not found
     or not d.is_active
     or (d.starts_at is not null and d.starts_at > now())
     or (d.expires_at is not null and d.expires_at <= now())
     or (d.usage_limit is not null and d.used_count >= d.usage_limit) then
    return jsonb_build_object('valid', false, 'message', 'That code is not valid or has expired');
  end if;

  if p_subtotal < d.min_order then
    return jsonb_build_object('valid', false,
      'message', 'Spend ₦' || to_char(d.min_order, 'FM999,999,999') || ' or more to use this code');
  end if;

  if d.first_order_only and auth.uid() is not null and exists (
    select 1 from public.orders o where o.user_id = auth.uid() and o.payment_status = 'paid'
  ) then
    return jsonb_build_object('valid', false, 'message', 'This code is for first orders only');
  end if;

  if d.once_per_customer and auth.uid() is not null and exists (
    select 1 from public.orders o
    where o.user_id = auth.uid() and o.payment_status = 'paid' and o.discount_code = d.code
  ) then
    return jsonb_build_object('valid', false, 'message', 'You have already used this code');
  end if;

  if d.type = 'percent' then
    amount := round(p_subtotal * d.value / 100, 2);
  elsif d.type = 'fixed' then
    amount := least(d.value, p_subtotal);
  end if;

  return jsonb_build_object(
    'valid', true,
    'code', d.code,
    'type', d.type,
    'value', d.value,
    'discount_amount', amount,
    'free_shipping', d.type = 'free_shipping',
    'message', case
      when d.type = 'percent' then d.code || ' applied, ' || trim(to_char(d.value, 'FM999')) || '% off'
      when d.type = 'fixed' then d.code || ' applied, ₦' || to_char(amount, 'FM999,999,999') || ' off'
      else d.code || ' applied, free delivery'
    end
  );
end;
$$;

grant execute on function public.check_discount(text, numeric) to anon, authenticated;
