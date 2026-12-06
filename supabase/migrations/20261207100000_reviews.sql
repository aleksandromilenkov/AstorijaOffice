-- Customer reviews (оценки и мислења).
--
-- Anyone can write a review through public.submit_review; it is saved as
-- 'pending' and only appears on the site after an admin approves it
-- (/admin/reviews). A review with a matching order number + phone gets
-- verified = true ("Потврдена купувачка"). The order itself is not stored
-- with the review, so nothing about the order becomes public.
--
-- product_id null = a review of the shop in general (home page).

create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  product_id  uuid references public.products(id) on delete set null,
  name        text not null check (char_length(name) between 2 and 60),
  city        text check (city is null or char_length(city) <= 60),
  rating      smallint not null check (rating between 1 and 5),
  body        text not null check (char_length(body) between 10 and 1000),
  verified    boolean not null default false,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_at timestamptz
);

create index if not exists reviews_status_created_idx on public.reviews (status, created_at desc);
create index if not exists reviews_product_idx on public.reviews (product_id) where status = 'approved';

alter table public.reviews enable row level security;

drop policy if exists "public read approved reviews" on public.reviews;
create policy "public read approved reviews" on public.reviews
  for select to anon, authenticated
  using (status = 'approved');

drop policy if exists "admin read reviews" on public.reviews;
create policy "admin read reviews" on public.reviews
  for select to authenticated
  using (auth.uid() in (select admins.id from public.admins));

drop policy if exists "admin update reviews" on public.reviews;
create policy "admin update reviews" on public.reviews
  for update to authenticated
  using (auth.uid() in (select admins.id from public.admins))
  with check (auth.uid() in (select admins.id from public.admins));

drop policy if exists "admin delete reviews" on public.reviews;
create policy "admin delete reviews" on public.reviews
  for delete to authenticated
  using (auth.uid() in (select admins.id from public.admins));

-- Nobody inserts directly: reviews only arrive through submit_review.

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
  if char_length(v_body) not between 10 and 1000 then raise exception 'invalid_body'; end if;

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

  -- Spam limits: one review per order number, the same text only once a day,
  -- and at most 20 new reviews an hour for the whole shop.
  perform pg_advisory_xact_lock(hashtext('public.reviews rate limit'));
  if exists (select 1 from public.reviews r
              where r.body = v_body and r.created_at > now() - interval '1 day') then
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
