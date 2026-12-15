-- =============================================================================
-- Free delivery for every order of 2000 den or more.
--
-- Until now an order below a group's minimum (e.g. fewer than 10 calendars)
-- paid that group's fee whatever its size. Now an order whose products come
-- to 2000 den or more (after promotions, before delivery) always ships free.
-- The calendar rule still applies to smaller orders.
--
-- Same function as in 20261201100000_delivery_fee.sql; only the block after
-- the delivery loop is new. Keep in step with deliveryFee() in
-- src/lib/pricing.js (FREE_DELIVERY_FROM).
-- =============================================================================

create or replace function public.place_order(
  p_name           text,
  p_phone          text,
  p_city           text,
  p_address        text,
  p_items          jsonb,
  p_terms_accepted boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uuid_re   constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  v_name      text := btrim(coalesce(p_name, ''));
  v_phone     text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_city      text := btrim(coalesce(p_city, ''));
  v_address   text := btrim(coalesce(p_address, ''));
  v_elem      jsonb;
  v_pid       text;
  v_vid       text;
  v_qty_text  text;
  v_qty       integer;
  v_product   record;
  v_variant   record;
  v_on_sale   boolean;
  v_has_vars  boolean;
  v_unit      integer;
  v_label     text;
  v_lines     jsonb := '[]'::jsonb;
  v_total     integer := 0;
  v_rule      jsonb;
  v_units     integer;
  v_groups    jsonb := '{}'::jsonb;   -- delivery group -> { units, free_from, fee }
  v_group     record;
  v_shipping  integer := 0;
  v_order_id  uuid;
begin
  if p_terms_accepted is distinct from true then
    raise exception 'terms_not_accepted';
  end if;

  -- ---- customer -----------------------------------------------------------
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'invalid_name';
  end if;
  if v_phone !~ '^07[0-9]{7}$' then
    raise exception 'invalid_phone';
  end if;
  if char_length(v_city) < 2 or char_length(v_city) > 60 then
    raise exception 'invalid_city';
  end if;
  if char_length(v_address) > 300 then
    raise exception 'invalid_address';
  end if;

  -- ---- items --------------------------------------------------------------
  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'too_many_items';
  end if;

  for v_elem in select value from jsonb_array_elements(p_items)
  loop
    v_pid := v_elem ->> 'product_id';
    if v_pid is null or v_pid !~* v_uuid_re then
      raise exception 'unknown_product';
    end if;

    v_qty_text := v_elem ->> 'quantity';
    if v_qty_text is null or v_qty_text !~ '^[0-9]{1,4}$' then
      raise exception 'invalid_quantity';
    end if;
    v_qty := v_qty_text::integer;
    if v_qty < 1 or v_qty > 1000 then
      raise exception 'invalid_quantity';
    end if;

    select p.id, p.title, p.slug, p.in_stock, p.price, p.sale_price, p.meta,
           (p.sale_price is not null
             and (p.sale_ends_at is null or p.sale_ends_at > now())) as on_sale
      into v_product
      from public.products p
     where p.id = v_pid::uuid;

    if not found then
      raise exception 'unknown_product';
    end if;
    if not v_product.in_stock then
      raise exception 'out_of_stock:%', v_product.title;
    end if;
    v_on_sale := v_product.on_sale;

    select exists (select 1 from public.product_variants pv where pv.product_id = v_product.id)
      into v_has_vars;

    v_vid := v_elem ->> 'variant_id';
    v_label := null;

    if v_has_vars then
      if v_vid is null or v_vid !~* v_uuid_re then
        raise exception 'variant_required:%', v_product.title;
      end if;
      select pv.id, pv.label, pv.price into v_variant
        from public.product_variants pv
       where pv.id = v_vid::uuid and pv.product_id = v_product.id;
      if not found then
        raise exception 'variant_required:%', v_product.title;
      end if;
      v_label := v_variant.label;
      v_unit := case
        when v_on_sale and v_product.price > 0
          then round(v_variant.price::numeric * v_product.sale_price / v_product.price)::integer
        else v_variant.price
      end;
    else
      v_vid := null;
      v_unit := case when v_on_sale then v_product.sale_price else v_product.price end;
    end if;

    v_total := v_total + v_unit * v_qty;

    -- Delivery rule (products.meta.delivery): products of one group count
    -- together; under free_from units the order pays the group's fee.
    -- Units per line: the option's leading number ("5 календари" = 5) × quantity.
    v_rule := v_product.meta -> 'delivery';
    if jsonb_typeof(v_rule) = 'object'
       and coalesce(v_rule ->> 'group', '') <> ''
       and coalesce(v_rule ->> 'free_from', '') ~ '^[0-9]{1,6}$'
       and coalesce(v_rule ->> 'fee', '') ~ '^[0-9]{1,6}$' then
      v_units := coalesce(substring(coalesce(v_label, '') from '^\s*([0-9]{1,6})')::integer, 1);
      if v_units < 1 then v_units := 1; end if;
      v_groups := jsonb_set(
        v_groups,
        array[v_rule ->> 'group'],
        jsonb_build_object(
          'units',     coalesce((v_groups -> (v_rule ->> 'group') ->> 'units')::integer, 0) + v_units * v_qty,
          'free_from', (v_rule ->> 'free_from')::integer,
          'fee',       (v_rule ->> 'fee')::integer
        )
      );
    end if;
    v_lines := v_lines || jsonb_build_object(
      'product_id',    v_product.id,
      'product_name',  v_product.title,
      'product_slug',  v_product.slug,
      'variant_id',    v_vid,
      'variant_label', v_label,
      'quantity',      v_qty,
      'unit_price',    v_unit,
      'line_total',    v_unit * v_qty
    );
  end loop;

  -- ---- delivery -----------------------------------------------------------
  -- One delivery per order: the highest fee among groups below their minimum.
  for v_group in select value from jsonb_each(v_groups)
  loop
    if (v_group.value ->> 'units')::integer < (v_group.value ->> 'free_from')::integer then
      v_shipping := greatest(v_shipping, (v_group.value ->> 'fee')::integer);
    end if;
  end loop;

  -- Orders of 2000 den or more (products, after promotions) always ship free.
  -- Same number as FREE_DELIVERY_FROM in src/lib/pricing.js.
  if v_total >= 2000 then
    v_shipping := 0;
  end if;

  -- ---- write --------------------------------------------------------------
  insert into public.orders
    (status, total_amount, shipping_fee, shipping_name, shipping_phone, shipping_city,
     shipping_address, terms_accepted_at)
  values
    ('received', v_total + v_shipping, v_shipping, v_name, v_phone, v_city, v_address, now())
  returning id into v_order_id;

  insert into public.order_items
    (order_id, product_id, product_name, variant_id, variant_label,
     quantity, unit_price, line_total)
  select v_order_id, l.product_id, l.product_name, l.variant_id, l.variant_label,
         l.quantity, l.unit_price, l.line_total
    from jsonb_to_recordset(v_lines) as l(
      product_id uuid, product_name text, variant_id uuid, variant_label text,
      quantity integer, unit_price integer, line_total integer
    );

  return jsonb_build_object(
    'order_id',     v_order_id,
    'subtotal',     v_total,
    'shipping_fee', v_shipping,
    'total_amount', v_total + v_shipping,
    'lines',        v_lines
  );
end;
$$;

revoke all on function public.place_order(text, text, text, text, jsonb, boolean) from public;
grant execute on function public.place_order(text, text, text, text, jsonb, boolean)
  to anon, authenticated, service_role;
