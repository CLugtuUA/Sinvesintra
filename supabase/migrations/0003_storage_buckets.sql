-- Stage 2: Supabase Storage Buckets & Object Policies

insert into storage.buckets (id, name, public)
values
  ('public-media', 'public-media', true),
  ('3d-models', '3d-models', true),
  ('digital-editions', 'digital-editions', false)
on conflict (id) do nothing;

-- Public read access for public-media & 3d-models
create policy "Public read access for public-media"
  on storage.objects for select
  using (bucket_id = 'public-media');

create policy "Public read access for 3d-models"
  on storage.objects for select
  using (bucket_id = '3d-models');

-- Admin write/update/delete across all platform buckets
create policy "Admins manage public-media objects"
  on storage.objects for all
  using (bucket_id = 'public-media' and public.is_admin())
  with check (bucket_id = 'public-media' and public.is_admin());

create policy "Admins manage 3d-models objects"
  on storage.objects for all
  using (bucket_id = '3d-models' and public.is_admin())
  with check (bucket_id = '3d-models' and public.is_admin());

create policy "Admins manage digital-editions objects"
  on storage.objects for all
  using (bucket_id = 'digital-editions' and public.is_admin())
  with check (bucket_id = 'digital-editions' and public.is_admin());
