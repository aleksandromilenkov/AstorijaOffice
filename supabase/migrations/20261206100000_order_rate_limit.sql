-- Protection against spam / bot orders.
--
-- Orders can only be created through public.place_order (anyone may call it
-- with the public key, which is how the shop works). Nothing limited how
-- often, so a bot could flood the shop with fake orders and notification
-- e-mails. This trigger runs on every new order row — whichever way it is
-- created — and refuses it when:
--   * the same phone number already placed 5 orders in the last hour
--     (error 'too_many_orders_phone'), or
--   * 30 orders in total arrived in the last 10 minutes — a safety net for a
--     flood with random phone numbers (error 'too_many_orders').
-- place_order's transaction is rolled back, so nothing is saved, and the
-- shop shows a friendly message (app/checkout/actions.js).
--
-- Normal shoppers never get near these limits; adjust the numbers below if
-- the shop ever gets that busy.

create or replace function public.limit_order_rate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_same_phone integer;
  v_all        integer;
begin
  -- One check at a time, so parallel requests can't all slip past the count.
  perform pg_advisory_xact_lock(hashtext('public.orders rate limit'));

  select count(*) into v_same_phone
    from public.orders
   where shipping_phone = new.shipping_phone
     and created_at > now() - interval '1 hour';
  if v_same_phone >= 5 then
    raise exception 'too_many_orders_phone';
  end if;

  select count(*) into v_all
    from public.orders
   where created_at > now() - interval '10 minutes';
  if v_all >= 30 then
    raise exception 'too_many_orders';
  end if;

  return new;
end;
$$;

revoke all on function public.limit_order_rate() from public;

drop trigger if exists orders_rate_limit on public.orders;
create trigger orders_rate_limit
  before insert on public.orders
  for each row execute function public.limit_order_rate();

-- Keep the two counts fast as orders accumulate.
create index if not exists orders_phone_created_at_idx on public.orders (shipping_phone, created_at desc);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
