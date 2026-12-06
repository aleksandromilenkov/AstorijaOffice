-- "Наши работи": a gallery of real printed jobs (shirts, cards, stickers …),
-- managed in the admin panel (/admin/works) and shown on /nashi-raboti and
-- on the category pages. Photos live on Cloudinary like product photos;
-- images[1] is the main one.

create table if not exists public.works (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  title       text not null check (char_length(title) between 2 and 120),
  description text check (description is null or char_length(description) <= 600),
  category_id uuid references public.categories(id) on delete set null,
  images      text[] not null check (cardinality(images) between 1 and 8 and array_position(images, null) is null),
  published   boolean not null default true,
  sort_order  integer not null default 0
);

create index if not exists works_published_idx on public.works (published, sort_order, created_at desc);
create index if not exists works_category_idx on public.works (category_id);

alter table public.works enable row level security;

drop policy if exists "public read published works" on public.works;
create policy "public read published works" on public.works
  for select to anon, authenticated
  using (published);

drop policy if exists "admin write works" on public.works;
create policy "admin write works" on public.works
  for all to authenticated
  using (auth.uid() in (select admins.id from public.admins))
  with check (auth.uid() in (select admins.id from public.admins));
