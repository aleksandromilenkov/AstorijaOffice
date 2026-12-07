-- Customers can attach files (logo, design, photo, PDF …) and a note to an
-- order. Files go to a PRIVATE storage bucket: customers can only upload,
-- never read or list; admins can open and download them.
--
-- Flow (app/checkout + components/store/CartBody):
--   1. the browser uploads each file to order-files/uploads/<random id>/<name>
--   2. place_order creates the order (unchanged)
--   3. add_order_details(order id, phone, note, files) saves the note and the
--      file list on the order — only with the order's full id + its phone,
--      only within 15 minutes of ordering, and only once.

alter table public.orders
  add column if not exists attachments jsonb not null default '[]'::jsonb
  check (jsonb_typeof(attachments) = 'array');

-- ---- storage bucket ---------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('order-files', 'order-files', false, 10485760) -- 10 MB per file
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

-- Anyone may upload into uploads/… with a print-file extension; nobody but
-- admins can read, list or delete.
drop policy if exists "customers upload order files" on storage.objects;
create policy "customers upload order files" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'order-files'
    and (storage.foldername(name))[1] = 'uploads'
    and lower(storage.extension(name)) in
      ('jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'svg', 'pdf', 'ai', 'eps', 'psd', 'cdr', 'tif', 'tiff')
  );

drop policy if exists "admins read order files" on storage.objects;
create policy "admins read order files" on storage.objects
  for select to authenticated
  using (bucket_id = 'order-files' and auth.uid() in (select admins.id from public.admins));

drop policy if exists "admins delete order files" on storage.objects;
create policy "admins delete order files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'order-files' and auth.uid() in (select admins.id from public.admins));

-- ---- note + files on a new order --------------------------------------------
create or replace function public.add_order_details(
  p_order_id uuid,
  p_phone    text,
  p_notes    text,
  p_files    jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_files jsonb := coalesce(p_files, '[]'::jsonb);
  v_file  jsonb;
  v_clean jsonb := '[]'::jsonb;
  v_path  text;
begin
  if v_notes is not null and char_length(v_notes) > 1000 then
    raise exception 'notes_too_long';
  end if;
  if jsonb_typeof(v_files) <> 'array' or jsonb_array_length(v_files) > 5 then
    raise exception 'too_many_files';
  end if;

  -- The order: just created by this customer, nothing attached yet.
  perform 1
     from public.orders o
    where o.id = p_order_id
      and o.shipping_phone = v_phone
      and o.created_at > now() - interval '15 minutes'
      and o.notes is null
      and o.attachments = '[]'::jsonb
    for update;
  if not found then
    raise exception 'order_not_found';
  end if;

  for v_file in select value from jsonb_array_elements(v_files)
  loop
    v_path := v_file ->> 'path';
    if v_path is null or v_path !~ '^uploads/[0-9a-f-]{36}/[^/]{1,150}$' then
      raise exception 'invalid_file';
    end if;
    -- Only files that really were uploaded to the bucket.
    if not exists (select 1 from storage.objects so where so.bucket_id = 'order-files' and so.name = v_path) then
      raise exception 'invalid_file';
    end if;
    v_clean := v_clean || jsonb_build_object(
      'path', v_path,
      'name', left(coalesce(v_file ->> 'name', ''), 150),
      'size', case when (v_file ->> 'size') ~ '^[0-9]{1,9}$' then (v_file ->> 'size')::integer else null end,
      'type', left(coalesce(v_file ->> 'type', ''), 100)
    );
  end loop;

  if v_notes is null and jsonb_array_length(v_clean) = 0 then
    return;
  end if;

  update public.orders
     set notes = v_notes,
         attachments = v_clean
   where id = p_order_id;
end;
$$;

revoke all on function public.add_order_details(uuid, text, text, jsonb) from public;
grant execute on function public.add_order_details(uuid, text, text, jsonb)
  to anon, authenticated, service_role;
