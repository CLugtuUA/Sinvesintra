alter table public.orders
  add column if not exists paypal_request_id text;

create unique index if not exists idx_orders_paypal_request_id
  on public.orders (paypal_request_id)
  where paypal_request_id is not null;

create unique index if not exists idx_orders_paypal_capture_id
  on public.orders (paypal_capture_id)
  where paypal_capture_id is not null;

create table if not exists public.paypal_webhook_events (
  paypal_event_id text primary key,
  event_type text not null,
  resource_id text,
  status text not null check (status in ('processing', 'processed', 'ignored', 'failed')),
  attempts integer not null default 1 check (attempts > 0),
  processing_started_at timestamptz not null default now(),
  processed_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.paypal_webhook_events enable row level security;
revoke all on public.paypal_webhook_events from public, anon, authenticated;
grant all on public.paypal_webhook_events to service_role;

create or replace function public.record_paypal_order(
  p_paypal_order_id text,
  p_paypal_request_id text,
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
  if nullif(trim(p_paypal_order_id), '') is null
    or nullif(trim(p_paypal_request_id), '') is null
    or p_user_id is null
    or nullif(trim(p_customer_email), '') is null then
    raise exception 'Required PayPal order details are missing.';
  end if;

  select * into v_order
  from public.orders
  where paypal_request_id = p_paypal_request_id;

  if found then
    if v_order.paypal_order_id is distinct from p_paypal_order_id
      or v_order.user_id is distinct from p_user_id
      or v_order.amount_total_cents is distinct from p_amount_total_cents
      or v_order.currency is distinct from p_currency
      or not exists (
        select 1 from public.order_items
        where order_id = v_order.id and product_id = p_product_id
      ) then
      raise exception 'PayPal request ID is already associated with a different order.';
    end if;
    return v_order.id;
  end if;

  select * into v_product
  from public.bookstore_products
  where id = p_product_id and status = 'published';

  if not found or v_product.price_cents <= 0 then
    raise exception 'Edition is not available for paid checkout.';
  end if;

  if v_product.price_cents is distinct from p_amount_total_cents
    or v_product.currency is distinct from p_currency then
    raise exception 'Order price does not match the published edition.';
  end if;

  begin
    insert into public.orders (
      user_id,
      customer_email,
      paypal_order_id,
      paypal_request_id,
      amount_total_cents,
      currency,
      status
    )
    values (
      p_user_id,
      trim(p_customer_email),
      p_paypal_order_id,
      p_paypal_request_id,
      p_amount_total_cents,
      p_currency,
      'pending'
    )
    returning * into v_order;

    insert into public.order_items (order_id, product_id, unit_price_cents)
    values (v_order.id, p_product_id, p_amount_total_cents);
  exception when unique_violation then
    select * into v_order
    from public.orders
    where paypal_request_id = p_paypal_request_id;

    if found
      and v_order.paypal_order_id = p_paypal_order_id
      and v_order.user_id = p_user_id
      and v_order.amount_total_cents = p_amount_total_cents
      and v_order.currency = p_currency
      and exists (
        select 1 from public.order_items
        where order_id = v_order.id and product_id = p_product_id
      ) then
      return v_order.id;
    end if;
    raise exception 'Unable to record PayPal order.';
  end;

  return v_order.id;
end;
$$;

create or replace function public.settle_paypal_order(
  p_paypal_order_id text,
  p_capture_id text,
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
  where paypal_order_id = p_paypal_order_id
  for update;

  if not found then
    raise exception 'Matching PayPal order record not found.';
  end if;

  if p_amount_total_cents is null
    or p_currency is null
    or v_order.amount_total_cents is distinct from p_amount_total_cents
    or v_order.currency is distinct from p_currency then
    raise exception 'Captured amount does not match the recorded order.';
  end if;

  if nullif(trim(p_capture_id), '') is null then
    raise exception 'PayPal capture ID is missing.';
  end if;

  if v_order.status = 'refunded' then
    return v_order.id;
  end if;

  if v_order.status = 'paid' then
    if v_order.paypal_capture_id is not null
      and v_order.paypal_capture_id is distinct from p_capture_id then
      raise exception 'PayPal order is already settled with a different capture.';
    end if;
    return v_order.id;
  end if;

  if v_order.status <> 'pending' then
    raise exception 'PayPal order cannot be settled from its current status.';
  end if;

  if not exists (
    select 1 from public.order_items where order_id = v_order.id
  ) then
    raise exception 'PayPal order has no recorded items.';
  end if;

  v_email := coalesce(nullif(trim(p_payer_email), ''), v_order.customer_email);

  update public.orders
  set status = 'paid',
      paypal_capture_id = p_capture_id,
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

create or replace function public.refund_paypal_order(
  p_capture_id text,
  p_paypal_order_id text
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  if nullif(trim(p_capture_id), '') is null
    and nullif(trim(p_paypal_order_id), '') is null then
    raise exception 'PayPal refund reference is missing.';
  end if;

  select * into v_order
  from public.orders
  where (
      nullif(trim(p_capture_id), '') is not null
      and paypal_capture_id = trim(p_capture_id)
    )
    or (
      nullif(trim(p_capture_id), '') is null
      and nullif(trim(p_paypal_order_id), '') is not null
      and paypal_order_id = trim(p_paypal_order_id)
    )
  order by created_at desc
  limit 1
  for update;

  if not found then
    return null;
  end if;

  if v_order.status not in ('paid', 'refunded') then
    raise exception 'PayPal order cannot be refunded from its current status.';
  end if;

  update public.orders
  set status = 'refunded',
      paypal_capture_id = coalesce(paypal_capture_id, p_capture_id)
  where id = v_order.id;

  delete from public.entitlements where order_id = v_order.id;

  return v_order.id;
end;
$$;

create or replace function public.claim_paypal_webhook_event(
  p_paypal_event_id text,
  p_event_type text,
  p_resource_id text
)
returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_claimed text;
begin
  insert into public.paypal_webhook_events (
    paypal_event_id,
    event_type,
    resource_id,
    status
  )
  values (
    p_paypal_event_id,
    p_event_type,
    p_resource_id,
    'processing'
  )
  on conflict (paypal_event_id) do update
  set event_type = excluded.event_type,
      resource_id = excluded.resource_id,
      status = 'processing',
      attempts = paypal_webhook_events.attempts + 1,
      processing_started_at = now(),
      last_error = null,
      updated_at = now()
  where paypal_webhook_events.status = 'failed'
    or (
      paypal_webhook_events.status = 'processing'
      and paypal_webhook_events.processing_started_at < now() - interval '5 minutes'
    )
  returning paypal_event_id into v_claimed;

  return v_claimed is not null;
end;
$$;

create or replace function public.finish_paypal_webhook_event(
  p_paypal_event_id text,
  p_status text
)
returns void
language plpgsql
set search_path = public
as $$
begin
  if p_status not in ('processed', 'ignored') then
    raise exception 'Invalid PayPal webhook completion status.';
  end if;

  update public.paypal_webhook_events
  set status = p_status,
      processed_at = now(),
      updated_at = now(),
      last_error = null
  where paypal_event_id = p_paypal_event_id
    and status = 'processing';

  if not found then
    raise exception 'PayPal webhook event is not being processed.';
  end if;
end;
$$;

create or replace function public.fail_paypal_webhook_event(
  p_paypal_event_id text,
  p_error text
)
returns void
language plpgsql
set search_path = public
as $$
begin
  update public.paypal_webhook_events
  set status = 'failed',
      last_error = left(coalesce(p_error, 'Unknown processing error.'), 2000),
      updated_at = now()
  where paypal_event_id = p_paypal_event_id
    and status = 'processing';
end;
$$;

revoke all on function public.record_paypal_order(text, text, uuid, text, uuid, integer, text)
  from public, anon, authenticated;
revoke all on function public.settle_paypal_order(text, text, text, integer, text, jsonb)
  from public, anon, authenticated;
revoke all on function public.refund_paypal_order(text, text)
  from public, anon, authenticated;
revoke all on function public.claim_paypal_webhook_event(text, text, text)
  from public, anon, authenticated;
revoke all on function public.finish_paypal_webhook_event(text, text)
  from public, anon, authenticated;
revoke all on function public.fail_paypal_webhook_event(text, text)
  from public, anon, authenticated;

grant execute on function public.record_paypal_order(text, text, uuid, text, uuid, integer, text)
  to service_role;
grant execute on function public.settle_paypal_order(text, text, text, integer, text, jsonb)
  to service_role;
grant execute on function public.refund_paypal_order(text, text)
  to service_role;
grant execute on function public.claim_paypal_webhook_event(text, text, text)
  to service_role;
grant execute on function public.finish_paypal_webhook_event(text, text)
  to service_role;
grant execute on function public.fail_paypal_webhook_event(text, text)
  to service_role;
