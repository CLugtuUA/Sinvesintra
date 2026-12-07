alter table public.orders
  add column if not exists paymongo_request_id text,
  add column if not exists paymongo_checkout_session_id text,
  add column if not exists paymongo_payment_id text;

create unique index if not exists idx_orders_paymongo_request_id
  on public.orders (paymongo_request_id)
  where paymongo_request_id is not null;
create unique index if not exists idx_orders_paymongo_checkout_session_id
  on public.orders (paymongo_checkout_session_id)
  where paymongo_checkout_session_id is not null;
create unique index if not exists idx_orders_paymongo_payment_id
  on public.orders (paymongo_payment_id)
  where paymongo_payment_id is not null;

alter table public.donations
  add column if not exists paymongo_checkout_session_id text,
  add column if not exists paymongo_payment_id text;

create unique index if not exists idx_donations_paymongo_checkout_session_id
  on public.donations (paymongo_checkout_session_id)
  where paymongo_checkout_session_id is not null;
create unique index if not exists idx_donations_paymongo_payment_id
  on public.donations (paymongo_payment_id)
  where paymongo_payment_id is not null;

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
    or p_currency is null
    or p_currency !~ '^[A-Z]{3}$' then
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

revoke all on function public.record_paypal_donation(uuid, text, uuid, integer, text)
  from public, anon, authenticated;
grant execute on function public.record_paypal_donation(uuid, text, uuid, integer, text)
  to service_role;

create or replace function public.record_paymongo_order(
  p_paymongo_checkout_session_id text,
  p_paymongo_request_id text,
  p_user_id uuid,
  p_customer_email text,
  p_product_id uuid,
  p_amount_total_cents integer,
  p_currency text
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_product public.bookstore_products%rowtype;
  v_order public.orders%rowtype;
begin
  if nullif(trim(p_paymongo_checkout_session_id), '') is null
    or nullif(trim(p_paymongo_request_id), '') is null
    or p_user_id is null
    or nullif(trim(p_customer_email), '') is null
    or p_currency is distinct from 'PHP' then
    raise exception 'Required GCash order details are invalid.';
  end if;

  select * into v_order
  from public.orders
  where paymongo_request_id = p_paymongo_request_id;

  if found then
    if v_order.paymongo_checkout_session_id is distinct from p_paymongo_checkout_session_id
      or v_order.user_id is distinct from p_user_id
      or v_order.amount_total_cents is distinct from p_amount_total_cents
      or v_order.currency is distinct from p_currency
      or not exists (
        select 1 from public.order_items
        where order_id = v_order.id and product_id = p_product_id
      ) then
      raise exception 'GCash request ID is already associated with a different order.';
    end if;
    return v_order.id;
  end if;

  select * into v_product
  from public.bookstore_products
  where id = p_product_id and status = 'published';

  if not found or v_product.price_cents < 100 or v_product.price_cents > 10000000 then
    raise exception 'Edition is not available for GCash checkout.';
  end if;
  if v_product.price_cents is distinct from p_amount_total_cents
    or v_product.currency is distinct from p_currency then
    raise exception 'GCash order price does not match the published edition.';
  end if;

  insert into public.orders (
    user_id,
    customer_email,
    paymongo_request_id,
    paymongo_checkout_session_id,
    amount_total_cents,
    currency,
    status
  )
  values (
    p_user_id,
    trim(p_customer_email),
    trim(p_paymongo_request_id),
    trim(p_paymongo_checkout_session_id),
    p_amount_total_cents,
    p_currency,
    'pending'
  )
  returning * into v_order;

  insert into public.order_items (order_id, product_id, unit_price_cents)
  values (v_order.id, p_product_id, p_amount_total_cents);

  return v_order.id;
end;
$$;

create or replace function public.settle_paymongo_order(
  p_paymongo_checkout_session_id text,
  p_paymongo_payment_id text,
  p_payer_email text,
  p_amount_total_cents integer,
  p_currency text,
  p_raw_payload jsonb
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_email text;
begin
  select * into v_order
  from public.orders
  where paymongo_checkout_session_id = p_paymongo_checkout_session_id
  for update;

  if not found then
    raise exception 'Matching GCash order record not found.';
  end if;

  if p_amount_total_cents is null
    or p_currency is distinct from 'PHP'
    or v_order.amount_total_cents is distinct from p_amount_total_cents
    or v_order.currency is distinct from p_currency
    or nullif(trim(p_paymongo_payment_id), '') is null then
    raise exception 'GCash payment does not match the recorded order.';
  end if;

  if v_order.status = 'refunded' then
    return v_order.id;
  end if;
  if v_order.status = 'paid' then
    if v_order.paymongo_payment_id is distinct from p_paymongo_payment_id then
      raise exception 'GCash order was settled with a different payment.';
    end if;
    return v_order.id;
  end if;
  if v_order.status <> 'pending' then
    raise exception 'GCash order cannot be settled from its current status.';
  end if;
  if not exists (
    select 1 from public.order_items where order_id = v_order.id
  ) then
    raise exception 'GCash order has no recorded items.';
  end if;

  v_email := coalesce(nullif(trim(p_payer_email), ''), v_order.customer_email);
  update public.orders
  set status = 'paid',
      paymongo_payment_id = trim(p_paymongo_payment_id),
      customer_email = v_email,
      raw_payload = coalesce(p_raw_payload, '{}'::jsonb)
  where id = v_order.id;

  insert into public.entitlements (user_id, email, product_id, order_id)
  select v_order.user_id, v_email, oi.product_id, v_order.id
  from public.order_items oi
  where oi.order_id = v_order.id
  on conflict (order_id, product_id) do update
  set user_id = excluded.user_id,
      email = excluded.email;

  return v_order.id;
end;
$$;

create or replace function public.record_paymongo_donation(
  p_request_id uuid,
  p_paymongo_checkout_session_id text,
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
    or nullif(trim(p_paymongo_checkout_session_id), '') is null
    or p_amount_cents not between 100 and 100000
    or p_currency is distinct from 'PHP' then
    raise exception 'GCash donation details are invalid.';
  end if;

  insert into public.donations (
    request_id,
    paymongo_checkout_session_id,
    user_id,
    frequency,
    amount_cents,
    currency,
    status
  )
  values (
    p_request_id,
    trim(p_paymongo_checkout_session_id),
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

    if v_donation.paymongo_checkout_session_id is distinct from trim(p_paymongo_checkout_session_id)
      or v_donation.user_id is distinct from p_user_id
      or v_donation.amount_cents is distinct from p_amount_cents
      or v_donation.currency is distinct from p_currency then
      raise exception 'GCash donation request ID is already in use.';
    end if;
  end if;

  return v_donation.id;
end;
$$;

create or replace function public.settle_paymongo_donation(
  p_paymongo_checkout_session_id text,
  p_paymongo_payment_id text,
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
  where paymongo_checkout_session_id = p_paymongo_checkout_session_id
  for update;

  if not found then
    raise exception 'Matching GCash donation was not found.';
  end if;
  if v_donation.amount_cents is distinct from p_amount_cents
    or v_donation.currency is distinct from p_currency
    or p_currency is distinct from 'PHP'
    or nullif(trim(p_paymongo_payment_id), '') is null then
    raise exception 'GCash payment does not match the recorded donation.';
  end if;
  if v_donation.status = 'refunded' then
    return v_donation.id;
  end if;
  if v_donation.status = 'completed' then
    if v_donation.paymongo_payment_id is distinct from p_paymongo_payment_id then
      raise exception 'Donation was completed with a different payment.';
    end if;
    return v_donation.id;
  end if;
  if v_donation.status <> 'pending' then
    raise exception 'Donation cannot be settled from its current status.';
  end if;

  update public.donations
  set status = 'completed',
      paymongo_payment_id = trim(p_paymongo_payment_id),
      donor_email = coalesce(nullif(trim(p_donor_email), ''), donor_email),
      completed_at = now()
  where id = v_donation.id;

  return v_donation.id;
end;
$$;

revoke all on function public.record_paymongo_order(text, text, uuid, text, uuid, integer, text)
  from public, anon, authenticated;
revoke all on function public.settle_paymongo_order(text, text, text, integer, text, jsonb)
  from public, anon, authenticated;
revoke all on function public.record_paymongo_donation(uuid, text, uuid, integer, text)
  from public, anon, authenticated;
revoke all on function public.settle_paymongo_donation(text, text, integer, text, text)
  from public, anon, authenticated;

grant execute on function public.record_paymongo_order(text, text, uuid, text, uuid, integer, text)
  to service_role;
grant execute on function public.settle_paymongo_order(text, text, text, integer, text, jsonb)
  to service_role;
grant execute on function public.record_paymongo_donation(uuid, text, uuid, integer, text)
  to service_role;
grant execute on function public.settle_paymongo_donation(text, text, integer, text, text)
  to service_role;
