alter table public.visual_works
  add column if not exists media_type text not null default 'image'
    check (media_type in ('image', 'video')),
  add column if not exists video_path text,
  add column if not exists video_product_id uuid
    references public.bookstore_products(id) on delete set null;

alter table public.visual_works
  alter column image_path drop not null;

create unique index if not exists idx_visual_works_video_product_id
  on public.visual_works (video_product_id)
  where video_product_id is not null;

alter table public.bookstore_products
  drop constraint if exists bookstore_products_product_type_check;
alter table public.bookstore_products
  add constraint bookstore_products_product_type_check
  check (product_type in ('ebook_pdf', 'ebook_epub', 'bundle', 'monograph', 'video'));

insert into storage.buckets (id, name, public, allowed_mime_types)
values (
  'visual-videos',
  'visual-videos',
  false,
  array['video/mp4', 'video/webm']
)
on conflict (id) do update
set public = false,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins manage visual videos"
  on storage.objects for all
  using (bucket_id = 'visual-videos' and public.is_admin())
  with check (bucket_id = 'visual-videos' and public.is_admin());

create or replace function public.save_visual_work(
  p_id uuid,
  p_title text,
  p_slug text,
  p_series_id uuid,
  p_media_type text,
  p_medium text,
  p_year_label text,
  p_dimensions text,
  p_image_path text,
  p_video_path text,
  p_video_price_cents integer,
  p_video_currency text,
  p_caption text,
  p_linked_publication_id uuid,
  p_status text,
  p_sort_order integer
)
returns table (id uuid, video_product_id uuid)
language plpgsql
set search_path = public
as $$
declare
  v_work public.visual_works%rowtype;
  v_product_id uuid;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Administrator privileges required.';
  end if;

  if nullif(trim(p_title), '') is null
    or nullif(trim(p_slug), '') is null
    or p_media_type not in ('image', 'video')
    or p_status not in ('draft', 'published', 'archived')
    or p_sort_order < 0 then
    raise exception 'Visual work details are invalid.';
  end if;

  if p_media_type = 'image' and nullif(trim(p_image_path), '') is null then
    raise exception 'An archival image plate is required.';
  end if;
  if p_media_type = 'video' and (
    nullif(trim(p_video_path), '') is null
    or p_video_price_cents not between 0 and 10000000
    or p_video_currency is null
    or p_video_currency !~ '^[A-Z]{3}$'
  ) then
    raise exception 'Video file or pricing details are invalid.';
  end if;

  if p_id is not null then
    select * into v_work
    from public.visual_works
    where visual_works.id = p_id
    for update;

    if not found then
      raise exception 'Visual work was not found.';
    end if;
  end if;

  if p_media_type = 'video' then
    if v_work.video_product_id is not null then
      update public.bookstore_products
      set title = trim(p_title),
          slug = trim(p_slug),
          description = coalesce(p_caption, ''),
          price_cents = p_video_price_cents,
          currency = p_video_currency,
          product_type = 'video',
          asset_storage_path = trim(p_video_path),
          preview_image_path = nullif(trim(p_image_path), ''),
          status = p_status
      where bookstore_products.id = v_work.video_product_id
        and bookstore_products.product_type = 'video'
      returning bookstore_products.id into v_product_id;
    end if;

    if v_product_id is null then
      insert into public.bookstore_products (
        title,
        slug,
        description,
        price_cents,
        currency,
        product_type,
        asset_storage_path,
        preview_image_path,
        status
      )
      values (
        trim(p_title),
        trim(p_slug),
        coalesce(p_caption, ''),
        p_video_price_cents,
        p_video_currency,
        'video',
        trim(p_video_path),
        nullif(trim(p_image_path), ''),
        p_status
      )
      returning bookstore_products.id into v_product_id;
    end if;
  elsif v_work.video_product_id is not null then
    update public.bookstore_products
    set status = 'archived'
    where bookstore_products.id = v_work.video_product_id
      and bookstore_products.product_type = 'video';
  end if;

  if v_work.id is null then
    insert into public.visual_works (
      title,
      slug,
      series_id,
      media_type,
      medium,
      year_label,
      dimensions,
      image_path,
      video_path,
      video_product_id,
      caption,
      linked_publication_id,
      status,
      sort_order
    )
    values (
      trim(p_title),
      trim(p_slug),
      p_series_id,
      p_media_type,
      coalesce(p_medium, ''),
      coalesce(p_year_label, ''),
      coalesce(p_dimensions, ''),
      nullif(trim(p_image_path), ''),
      case when p_media_type = 'video' then trim(p_video_path) else null end,
      v_product_id,
      coalesce(p_caption, ''),
      p_linked_publication_id,
      p_status,
      p_sort_order
    )
    returning visual_works.id into v_work.id;
  else
    update public.visual_works
    set title = trim(p_title),
        slug = trim(p_slug),
        series_id = p_series_id,
        media_type = p_media_type,
        medium = coalesce(p_medium, ''),
        year_label = coalesce(p_year_label, ''),
        dimensions = coalesce(p_dimensions, ''),
        image_path = nullif(trim(p_image_path), ''),
        video_path = case when p_media_type = 'video' then trim(p_video_path) else null end,
        video_product_id = v_product_id,
        caption = coalesce(p_caption, ''),
        linked_publication_id = p_linked_publication_id,
        status = p_status,
        sort_order = p_sort_order
    where visual_works.id = p_id
    returning visual_works.id into v_work.id;
  end if;

  return query select v_work.id, v_product_id;
end;
$$;

create or replace function public.delete_visual_work(p_id uuid)
returns void
language plpgsql
set search_path = public
as $$
declare
  v_product_id uuid;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Administrator privileges required.';
  end if;

  select video_product_id into v_product_id
  from public.visual_works
  where id = p_id
  for update;

  if v_product_id is not null then
    update public.bookstore_products
    set status = 'archived'
    where id = v_product_id
      and product_type = 'video';
  end if;

  delete from public.visual_works
  where id = p_id;
end;
$$;

revoke all on function public.save_visual_work(
  uuid, text, text, uuid, text, text, text, text, text, text, integer, text, text, uuid, text, integer
) from public, anon;
revoke all on function public.delete_visual_work(uuid) from public, anon;
grant execute on function public.save_visual_work(
  uuid, text, text, uuid, text, text, text, text, text, text, integer, text, text, uuid, text, integer
) to authenticated;
grant execute on function public.delete_visual_work(uuid) to authenticated;
