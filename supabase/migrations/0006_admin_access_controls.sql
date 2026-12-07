-- Admin-managed email grants for additional administrators.
create table if not exists public.admin_email_grants (
  email text primary key check (email = lower(btrim(email))),
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.admin_email_grants enable row level security;

grant select, insert, update, delete on public.admin_email_grants to authenticated;

drop policy if exists "Admins manage admin email grants" on public.admin_email_grants;
create policy "Admins manage admin email grants"
  on public.admin_email_grants for all
  using (public.is_admin())
  with check (public.is_admin());

-- Preserve every administrator already established by earlier migrations.
insert into public.admin_email_grants (email, granted_by)
select lower(btrim(email)), id
from public.profiles
where role = 'admin' and nullif(btrim(email), '') is not null
on conflict (email) do nothing;

-- Preserve the bootstrap and explicitly approved identities if accounts are created later.
insert into public.admin_email_grants (email)
values
  ('sinvesintra@gmail.com'),
  ('sivougastrell@gmail.com')
on conflict (email) do nothing;

-- Future sign-ins for an approved address are created with the admin role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    case
      when exists (
        select 1
        from public.admin_email_grants
        where email = lower(btrim(coalesce(new.email, '')))
      ) then 'admin'
      else 'reader'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Grant an address and promote its profile atomically, if it already exists.
create or replace function public.grant_admin_access(target_email text)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  normalized_email text := lower(btrim(target_email));
  target_profile_id uuid;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Administrator privileges required.';
  end if;

  if normalized_email is null
    or char_length(normalized_email) > 254
    or normalized_email !~ '^[^@]+@[^@]+\.[^@]+$'
  then
    raise exception 'A valid email address is required.';
  end if;

  insert into public.admin_email_grants (email, granted_by)
  values (normalized_email, auth.uid())
  on conflict (email) do nothing;

  select id into target_profile_id
  from public.profiles
  where lower(btrim(email)) = normalized_email
  limit 1;

  if target_profile_id is not null then
    update public.profiles
    set role = 'admin'
    where id = target_profile_id;
  end if;

  return target_profile_id is not null;
end;
$$;

revoke all on function public.grant_admin_access(text) from public, anon;
grant execute on function public.grant_admin_access(text) to authenticated;