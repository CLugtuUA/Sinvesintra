create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique,
  user_id uuid references public.profiles(id) on delete set null,
  donor_email text,
  frequency text not null check (frequency in ('one_time', 'monthly')),
  amount_cents integer not null check (amount_cents between 100 and 100000),
  currency text not null default 'USD',
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'refunded', 'failed')),
  paypal_order_id text unique,
  paypal_payment_id text unique,
  paypal_subscription_id text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  refunded_at timestamptz
);

create index if not exists idx_donations_created_at
  on public.donations (created_at desc);
create index if not exists idx_donations_user_id
  on public.donations (user_id);
create index if not exists idx_donations_subscription_id
  on public.donations (paypal_subscription_id);

create table if not exists public.paypal_donation_subscriptions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  paypal_subscription_id text not null unique,
  paypal_plan_id text not null,
  user_id uuid references public.profiles(id) on delete set null,
  donor_email text,
  amount_cents integer not null check (amount_cents between 100 and 100000),
  currency text not null default 'USD',
  status text not null default 'approval_pending'
    check (status in ('approval_pending', 'active', 'suspended', 'cancelled', 'expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  cancelled_at timestamptz,
  last_payment_at timestamptz
);

create index if not exists idx_paypal_donation_subscriptions_user_id
  on public.paypal_donation_subscriptions (user_id);
create index if not exists idx_paypal_donation_subscriptions_status
  on public.paypal_donation_subscriptions (status);

create trigger trg_paypal_donation_subscriptions_updated_at
  before update on public.paypal_donation_subscriptions
  for each row execute function public.set_updated_at();

alter table public.donations enable row level security;
alter table public.paypal_donation_subscriptions enable row level security;

create policy "Admins can view donations"
  on public.donations for select
  using (public.is_admin());

create policy "Admins can view donation subscriptions"
  on public.paypal_donation_subscriptions for select
  using (public.is_admin());

revoke all on public.donations from anon, authenticated;
revoke all on public.paypal_donation_subscriptions from anon, authenticated;
grant select on public.donations to authenticated;
grant select on public.paypal_donation_subscriptions to authenticated;
grant all on public.donations to service_role;
grant all on public.paypal_donation_subscriptions to service_role;

create or replace function public.record_paypal_donation(
  p_request_id uuid,
  p_paypal_order_id text,
  p_user_id uuid,
  p_amount_cents integer,
  p_currency text
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_donation public.donations%rowtype;
begin
  if p_request_id is null
    or nullif(trim(p_paypal_order_id), '') is null
    or p_amount_cents not between 100 and 100000
    or p_currency is distinct from 'USD' then
    raise exception 'Donation details are invalid.';
  end if;

  insert into public.donations (
    request_id,
    paypal_order_id,
    user_id,
    frequency,
    amount_cents,
    currency,
    status
  )
  values (
    p_request_id,
    trim(p_paypal_order_id),
    p_user_id,
    'one_time',
    p_amount_cents,
    p_currency,
    'pending'
  )
  on conflict (request_id) do nothing
  returning * into v_donation;

  if not found then
    select * into v_donation
    from public.donations
    where request_id = p_request_id;

    if v_donation.paypal_order_id is distinct from trim(p_paypal_order_id)
      or v_donation.user_id is distinct from p_user_id
      or v_donation.amount_cents is distinct from p_amount_cents
      or v_donation.currency is distinct from p_currency then
      raise exception 'Donation request ID is already associated with a different payment.';
    end if;
  end if;

  return v_donation.id;
end;
$$;

create or replace function public.settle_paypal_donation(
  p_paypal_order_id text,
  p_paypal_payment_id text,
  p_amount_cents integer,
  p_currency text,
  p_donor_email text
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_donation public.donations%rowtype;
begin
  select * into v_donation
  from public.donations
  where paypal_order_id = p_paypal_order_id
  for update;

  if not found then
    raise exception 'Matching donation order was not found.';
  end if;

  if v_donation.amount_cents is distinct from p_amount_cents
    or v_donation.currency is distinct from p_currency
    or nullif(trim(p_paypal_payment_id), '') is null then
    raise exception 'Captured donation does not match the recorded amount.';
  end if;

  if v_donation.status = 'refunded' then
    return v_donation.id;
  end if;

  if v_donation.status = 'completed' then
    if v_donation.paypal_payment_id is distinct from p_paypal_payment_id then
      raise exception 'Donation has already been completed with a different payment.';
    end if;
    return v_donation.id;
  end if;

  if v_donation.status <> 'pending' then
    raise exception 'Donation cannot be settled from its current status.';
  end if;

  update public.donations
  set status = 'completed',
      paypal_payment_id = p_paypal_payment_id,
      donor_email = coalesce(nullif(trim(p_donor_email), ''), donor_email),
      completed_at = now()
  where id = v_donation.id;

  return v_donation.id;
end;
$$;

create or replace function public.record_paypal_donation_subscription(
  p_request_id uuid,
  p_paypal_subscription_id text,
  p_paypal_plan_id text,
  p_user_id uuid,
  p_amount_cents integer,
  p_currency text
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_subscription public.paypal_donation_subscriptions%rowtype;
begin
  if p_request_id is null
    or nullif(trim(p_paypal_subscription_id), '') is null
    or nullif(trim(p_paypal_plan_id), '') is null
    or p_amount_cents not between 100 and 100000
    or p_currency is distinct from 'USD' then
    raise exception 'Recurring donation details are invalid.';
  end if;

  insert into public.paypal_donation_subscriptions (
    request_id,
    paypal_subscription_id,
    paypal_plan_id,
    user_id,
    amount_cents,
    currency,
    status
  )
  values (
    p_request_id,
    trim(p_paypal_subscription_id),
    trim(p_paypal_plan_id),
    p_user_id,
    p_amount_cents,
    p_currency,
    'approval_pending'
  )
  on conflict (request_id) do nothing
  returning * into v_subscription;

  if not found then
    select * into v_subscription
    from public.paypal_donation_subscriptions
    where request_id = p_request_id;

    if v_subscription.paypal_subscription_id is distinct from trim(p_paypal_subscription_id)
      or v_subscription.paypal_plan_id is distinct from trim(p_paypal_plan_id)
      or v_subscription.user_id is distinct from p_user_id
      or v_subscription.amount_cents is distinct from p_amount_cents
      or v_subscription.currency is distinct from p_currency then
      raise exception 'Donation request ID is already associated with a different subscription.';
    end if;
  end if;

  return v_subscription.id;
end;
$$;

create or replace function public.update_paypal_donation_subscription(
  p_paypal_subscription_id text,
  p_status text,
  p_donor_email text default null
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_subscription public.paypal_donation_subscriptions%rowtype;
begin
  if p_status not in ('active', 'suspended', 'cancelled', 'expired') then
    raise exception 'Invalid donation subscription status.';
  end if;

  select * into v_subscription
  from public.paypal_donation_subscriptions
  where paypal_subscription_id = p_paypal_subscription_id
  for update;

  if not found then
    return null;
  end if;

  if v_subscription.status in ('cancelled', 'expired') then
    return v_subscription.id;
  end if;

  update public.paypal_donation_subscriptions
  set status = p_status,
      donor_email = coalesce(nullif(trim(p_donor_email), ''), donor_email),
      cancelled_at = case
        when p_status = 'cancelled' then coalesce(cancelled_at, now())
        else cancelled_at
      end
  where id = v_subscription.id;

  return v_subscription.id;
end;
$$;

create or replace function public.record_paypal_recurring_donation(
  p_paypal_subscription_id text,
  p_paypal_payment_id text,
  p_amount_cents integer,
  p_currency text,
  p_donor_email text
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_subscription public.paypal_donation_subscriptions%rowtype;
  v_donation_id uuid;
begin
  select * into v_subscription
  from public.paypal_donation_subscriptions
  where paypal_subscription_id = p_paypal_subscription_id
  for update;

  if not found then
    return null;
  end if;

  if v_subscription.amount_cents is distinct from p_amount_cents
    or v_subscription.currency is distinct from p_currency
    or nullif(trim(p_paypal_payment_id), '') is null then
    raise exception 'Recurring payment does not match the donation subscription.';
  end if;

  insert into public.donations (
    user_id,
    donor_email,
    frequency,
    amount_cents,
    currency,
    status,
    paypal_payment_id,
    paypal_subscription_id,
    completed_at
  )
  values (
    v_subscription.user_id,
    coalesce(nullif(trim(p_donor_email), ''), v_subscription.donor_email),
    'monthly',
    p_amount_cents,
    p_currency,
    'completed',
    trim(p_paypal_payment_id),
    v_subscription.paypal_subscription_id,
    now()
  )
  on conflict (paypal_payment_id) do nothing
  returning id into v_donation_id;

  if v_donation_id is null then
    select id into v_donation_id
    from public.donations
    where paypal_payment_id = trim(p_paypal_payment_id);
  end if;

  update public.paypal_donation_subscriptions
  set donor_email = coalesce(nullif(trim(p_donor_email), ''), donor_email),
      last_payment_at = now()
  where id = v_subscription.id;

  return v_donation_id;
end;
$$;

create or replace function public.refund_paypal_donation(
  p_paypal_payment_id text
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_donation_id uuid;
begin
  update public.donations
  set status = 'refunded',
      refunded_at = coalesce(refunded_at, now())
  where paypal_payment_id = p_paypal_payment_id
    and status = 'completed'
  returning id into v_donation_id;

  return v_donation_id;
end;
$$;

revoke all on function public.record_paypal_donation(uuid, text, uuid, integer, text)
  from public, anon, authenticated;
revoke all on function public.settle_paypal_donation(text, text, integer, text, text)
  from public, anon, authenticated;
revoke all on function public.record_paypal_donation_subscription(uuid, text, text, uuid, integer, text)
  from public, anon, authenticated;
revoke all on function public.update_paypal_donation_subscription(text, text, text)
  from public, anon, authenticated;
revoke all on function public.record_paypal_recurring_donation(text, text, integer, text, text)
  from public, anon, authenticated;
revoke all on function public.refund_paypal_donation(text)
  from public, anon, authenticated;

grant execute on function public.record_paypal_donation(uuid, text, uuid, integer, text)
  to service_role;
grant execute on function public.settle_paypal_donation(text, text, integer, text, text)
  to service_role;
grant execute on function public.record_paypal_donation_subscription(uuid, text, text, uuid, integer, text)
  to service_role;
grant execute on function public.update_paypal_donation_subscription(text, text, text)
  to service_role;
grant execute on function public.record_paypal_recurring_donation(text, text, integer, text, text)
  to service_role;
grant execute on function public.refund_paypal_donation(text)
  to service_role;
