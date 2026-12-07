-- Stage 7 Security: Restrict automatic/bootstrapped admin role exclusively to sinvesintra@gmail.com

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
      when lower(coalesce(new.email, '')) = 'sinvesintra@gmail.com' then 'admin'
      else 'reader'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

update public.profiles
set role = 'admin'
where lower(coalesce(email, '')) = 'sinvesintra@gmail.com';
