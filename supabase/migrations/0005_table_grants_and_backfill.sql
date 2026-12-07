-- Stage 7 Fix: Explicit schema/table/routine privileges for Supabase roles + profile backfill
-- RLS policies in 0002_rls_policies.sql enforce row-level and role-level authorization.

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all routines in schema public to service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all routines in schema public to authenticated;

grant select, insert on all tables in schema public to anon;
grant execute on all routines in schema public to anon;

alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant select, insert on tables to anon;

-- Backfill profiles for any existing auth.users and ensure sinvesintra@gmail.com is admin
insert into public.profiles (id, email, display_name, role)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data ->> 'display_name', ''),
  case
    when lower(coalesce(u.email, '')) = 'sinvesintra@gmail.com' then 'admin'
    else 'reader'
  end
from auth.users u
on conflict (id) do update
  set email = excluded.email,
      role = case
        when lower(coalesce(excluded.email, '')) = 'sinvesintra@gmail.com' then 'admin'
        else public.profiles.role
      end;
