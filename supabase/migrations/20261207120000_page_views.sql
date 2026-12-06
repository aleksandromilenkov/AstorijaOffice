-- Visitor statistics without cookies or personal data (/admin/statistika).
--
-- The site reports each page view to /api/track, which calls
-- public.track_page_view. Stored per view: the page, the referring website
-- (domain only), utm_source, device type and country code — plus a visitor
-- code: a hash of a random daily salt + IP + browser. The salt is replaced
-- every day and the old one deleted, so the code can't be linked to a person
-- or across days; the IP address itself is never stored. That is how
-- cookieless analytics tools count "unique visitors" without a consent banner.
--
-- Views older than 13 months are removed automatically.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.page_views (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path       text not null check (char_length(path) between 1 and 300),
  referrer   text check (referrer is null or char_length(referrer) <= 120),
  source     text check (source is null or char_length(source) <= 60),
  device     text not null check (device in ('mobile', 'tablet', 'desktop')),
  country    text check (country is null or country ~ '^[A-Z]{2}$'),
  visitor    text not null check (char_length(visitor) = 16)
);

create index if not exists page_views_created_idx on public.page_views (created_at desc);

-- Readable and writable only through the two functions below.
alter table public.page_views enable row level security;

create table if not exists public.analytics_salts (
  day  date primary key,
  salt text not null
);
alter table public.analytics_salts enable row level security;

create or replace function public.track_page_view(
  p_path     text,
  p_referrer text,
  p_source   text,
  p_device   text,
  p_country  text,
  p_ip       text,
  p_ua       text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path    text := left(btrim(coalesce(p_path, '')), 300);
  v_salt    text;
  v_visitor text;
begin
  if v_path = '' or left(v_path, 1) <> '/' or v_path like '/admin%' or v_path like '/api/%' then
    return;
  end if;

  -- Today's salt (created on the first view of the day; older ones deleted).
  select s.salt into v_salt from public.analytics_salts s where s.day = current_date;
  if v_salt is null then
    delete from public.analytics_salts where day < current_date;
    insert into public.analytics_salts (day, salt)
    values (current_date, encode(extensions.gen_random_bytes(24), 'hex'))
    on conflict (day) do nothing;
    select s.salt into v_salt from public.analytics_salts s where s.day = current_date;
  end if;

  v_visitor := left(encode(extensions.digest(v_salt || '|' || coalesce(p_ip, '') || '|' || coalesce(p_ua, ''), 'sha256'), 'hex'), 16);

  insert into public.page_views (path, referrer, source, device, country, visitor)
  values (
    v_path,
    nullif(left(lower(btrim(coalesce(p_referrer, ''))), 120), ''),
    nullif(left(lower(btrim(coalesce(p_source, ''))), 60), ''),
    case when p_device in ('mobile', 'tablet', 'desktop') then p_device else 'desktop' end,
    case when upper(coalesce(p_country, '')) ~ '^[A-Z]{2}$' then upper(p_country) else null end,
    v_visitor
  );

  -- Keep 13 months (checked about once in 500 views).
  if random() < 0.002 then
    delete from public.page_views where created_at < now() - interval '13 months';
  end if;
end;
$$;

revoke all on function public.track_page_view(text, text, text, text, text, text, text) from public;
grant execute on function public.track_page_view(text, text, text, text, text, text, text)
  to anon, authenticated, service_role;

-- Summary for the admin dashboard; refuses anyone who isn't an admin.
create or replace function public.page_view_stats(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days  integer := least(greatest(coalesce(p_days, 30), 1), 400);
  v_since timestamptz := date_trunc('day', now() at time zone 'Europe/Skopje') at time zone 'Europe/Skopje'
                         - make_interval(days => v_days - 1);
begin
  if auth.uid() is null or auth.uid() not in (select a.id from public.admins a) then
    raise exception 'not_admin';
  end if;

  return (
    with v as (
      select *, (created_at at time zone 'Europe/Skopje')::date as day
        from public.page_views
       where created_at >= v_since
    )
    select jsonb_build_object(
      'days', v_days,
      'views', (select count(*) from v),
      -- a visitor code only lives one day, so "visitors" = visitor-days
      'visitors', (select count(distinct (day, visitor)) from v),
      'by_day', coalesce((
        select jsonb_agg(jsonb_build_object('day', d.day, 'views', d.views, 'visitors', d.visitors) order by d.day)
          from (select day, count(*) as views, count(distinct visitor) as visitors from v group by day) d
      ), '[]'::jsonb),
      'pages', coalesce((
        select jsonb_agg(jsonb_build_object('path', p.path, 'views', p.views) order by p.views desc)
          from (select path, count(*) as views from v group by path order by count(*) desc limit 15) p
      ), '[]'::jsonb),
      'referrers', coalesce((
        select jsonb_agg(jsonb_build_object('name', r.referrer, 'views', r.views) order by r.views desc)
          from (select referrer, count(*) as views from v where referrer is not null
                group by referrer order by count(*) desc limit 10) r
      ), '[]'::jsonb),
      'sources', coalesce((
        select jsonb_agg(jsonb_build_object('name', s.source, 'views', s.views) order by s.views desc)
          from (select source, count(*) as views from v where source is not null
                group by source order by count(*) desc limit 10) s
      ), '[]'::jsonb),
      'devices', coalesce((
        select jsonb_agg(jsonb_build_object('name', d.device, 'views', d.views) order by d.views desc)
          from (select device, count(*) as views from v group by device) d
      ), '[]'::jsonb),
      'countries', coalesce((
        select jsonb_agg(jsonb_build_object('name', c.country, 'views', c.views) order by c.views desc)
          from (select country, count(*) as views from v where country is not null
                group by country order by count(*) desc limit 10) c
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.page_view_stats(integer) from public;
grant execute on function public.page_view_stats(integer) to authenticated, service_role;
