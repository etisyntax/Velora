-- =========================================
-- VELORA database, part 9: order limits
-- Unpaid orders hold stock for 30 minutes. Without a limit, a script
-- with free accounts could place many unpaid orders and make the whole
-- shop look sold out. Each shopper may now have at most 2 unpaid orders
-- waiting at once, and place at most 10 orders an hour.
-- Safe to run more than once.
-- =========================================

create or replace function public.limit_pending_orders()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.orders
      where user_id = new.user_id and payment_status = 'pending'
        and created_at > now() - interval '30 minutes') >= 2 then
    raise exception 'You already have orders waiting for payment. Pay for one or close it, then try again.';
  end if;
  if (select count(*) from public.orders
      where user_id = new.user_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many orders in a short time. Please try again in an hour.';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_pending_orders() from public, anon, authenticated;

drop trigger if exists limit_pending_orders on public.orders;
create trigger limit_pending_orders
  before insert on public.orders
  for each row execute function public.limit_pending_orders();
