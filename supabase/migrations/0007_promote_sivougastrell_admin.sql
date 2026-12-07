-- Grant the approved administrator email immediate access if its profile already exists.
-- This is an owner-applied migration; role changes normally require an authenticated admin.
begin;

insert into public.admin_email_grants (email)
values ('sivougastrell@gmail.com')
on conflict (email) do nothing;

alter table public.profiles disable trigger trg_profiles_prevent_role_escalation;

update public.profiles
set role = 'admin'
where lower(btrim(email)) = 'sivougastrell@gmail.com';

alter table public.profiles enable trigger trg_profiles_prevent_role_escalation;

commit;
