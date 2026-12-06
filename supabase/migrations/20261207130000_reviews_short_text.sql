-- Reviews may be short: "Супер!", "Одлично" — at least 2 characters
-- (was 10). Because short texts repeat between customers, the "same text
-- only once a day" spam rule now applies to the same name + same text.

alter table public.reviews drop constraint if exists reviews_body_check;
alter table public.reviews
  add constraint reviews_body_check check (char_length(body) between 2 and 1000);

create or replace function public.submit_review(
  p_product_id uuid,
  p_name       text,
  p_city       text,
  p_rating     integer,
  p_body       text,
  p_order_code text default null,
  p_phone      text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name     text := btrim(coalesce(p_name, ''));
  v_city     text := nullif(btrim(coalesce(p_city, '')), '');
  v_body     text := btrim(coalesce(p_body, ''));
  v_code     text := lower(regexp_replace(coalesce(p_order_code, ''), '[^0-9a-fA-F]', '', 'g'));
  v_phone    text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_verified boolean := false;
  v_id       uuid;
begin
  if char_length(v_name) not between 2 and 60 then raise exception 'invalid_name'; end if;
  if v_city is not null and char_length(v_city) > 60 then raise exception 'invalid_city'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'invalid_rating'; end if;
  if char_length(v_body) not between 2 and 1000 then raise exception 'invalid_body'; end if;

  if p_product_id is not null
     and not exists (select 1 from public.products p where p.id = p_product_id) then
    raise exception 'unknown_product';
  end if;

  -- Optional proof of purchase: order number (8 characters) + its phone.
  if v_code <> '' then
    if char_length(v_code) <> 8 or v_phone !~ '^07\d{7}$' then
      raise exception 'order_not_found';
    end if;
    select true into v_verified
      from public.orders o
     where left(o.id::text, 8) = v_code
       and o.shipping_phone = v_phone
       and o.status <> 'cancelled'
     limit 1;
    if not coalesce(v_verified, false) then
      raise exception 'order_not_found';
    end if;
  end if;

  -- Spam limits: the same name + text only once a day, and at most 20 new
  -- reviews an hour for the whole shop.
  perform pg_advisory_xact_lock(hashtext('public.reviews rate limit'));
  if exists (select 1 from public.reviews r
              where lower(r.name) = lower(v_name)
                and lower(r.body) = lower(v_body)
                and r.created_at > now() - interval '1 day') then
    raise exception 'duplicate_review';
  end if;
  if (select count(*) from public.reviews r where r.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too_many_reviews';
  end if;

  insert into public.reviews (product_id, name, city, rating, body, verified)
  values (p_product_id, v_name, v_city, p_rating, v_body, coalesce(v_verified, false))
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'verified', coalesce(v_verified, false));
end;
$$;

revoke all on function public.submit_review(uuid, text, text, integer, text, text, text) from public;
grant execute on function public.submit_review(uuid, text, text, integer, text, text, text)
  to anon, authenticated, service_role;
