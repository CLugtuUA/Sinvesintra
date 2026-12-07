-- Stage 2: Initial PostgreSQL Schema for Analytical Musings of Sinvesintra
-- Zero synthetic/fictional seed data; only structural singleton site_settings.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Trigger helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Profiles & Site Settings
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null default '',
  role text not null default 'reader' check (role in ('reader', 'admin')),
  appearance_preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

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
    'reader'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent non-admin users from escalating their own role via profile update
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if not exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    ) then
      raise exception 'Only administrators may modify account roles.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  default_environment text not null default 'academic' check (default_environment in ('academic', 'esoteric')),
  default_tokens jsonb not null default '{}'::jsonb,
  homepage_config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

insert into public.site_settings (id, default_environment, default_tokens, homepage_config)
values (1, 'academic', '{}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Taxonomies: Custom Publication Types, Categories, Collections
-- ---------------------------------------------------------------------------
create table if not exists public.publication_types (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  layout_template text not null default 'essay' check (layout_template in ('essay', 'monograph', 'folio', 'notes')),
  field_schema jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_publication_types_updated_at
  before update on public.publication_types
  for each row execute function public.set_updated_at();

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  parent_id uuid references public.categories(id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  cover_image_path text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  sort_order integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_collections_updated_at
  before update on public.collections
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Publications & Relations
-- ---------------------------------------------------------------------------
create table if not exists public.publications (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  abstract text not null default '',
  content_markdown text not null default '',
  content_json jsonb not null default '{}'::jsonb,
  footnotes jsonb not null default '[]'::jsonb,
  bibliography jsonb not null default '[]'::jsonb,
  custom_fields jsonb not null default '{}'::jsonb,
  publication_type_id uuid references public.publication_types(id) on delete set null,
  cover_image_path text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  access_level text not null default 'free' check (access_level in ('free', 'account', 'paid')),
  reading_time_minutes integer not null default 1 check (reading_time_minutes >= 1),
  featured boolean not null default false,
  author_id uuid references public.profiles(id) on delete set null,
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(subtitle, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(abstract, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(content_markdown, '')), 'C')
  ) stored,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_publications_status_published_at
  on public.publications (status, published_at desc);
create index if not exists idx_publications_type_id
  on public.publications (publication_type_id);
create index if not exists idx_publications_search_vector
  on public.publications using gin (search_vector);

create trigger trg_publications_updated_at
  before update on public.publications
  for each row execute function public.set_updated_at();

create table if not exists public.publication_categories (
  publication_id uuid not null references public.publications(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (publication_id, category_id)
);

create table if not exists public.collection_items (
  collection_id uuid not null references public.collections(id) on delete cascade,
  publication_id uuid not null references public.publications(id) on delete cascade,
  sort_order integer not null default 0,
  primary key (collection_id, publication_id)
);

-- ---------------------------------------------------------------------------
-- 4. Visual Archive & 3D Experience
-- ---------------------------------------------------------------------------
create table if not exists public.visual_series (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_visual_series_updated_at
  before update on public.visual_series
  for each row execute function public.set_updated_at();

create table if not exists public.visual_works (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  series_id uuid references public.visual_series(id) on delete set null,
  medium text not null default '',
  year_label text not null default '',
  dimensions text not null default '',
  image_path text not null,
  caption text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  linked_publication_id uuid references public.publications(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_visual_works_updated_at
  before update on public.visual_works
  for each row execute function public.set_updated_at();

create table if not exists public.scene_models (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  source_type text not null default 'procedural' check (source_type in ('procedural', 'uploaded_glb')),
  model_storage_path text,
  camera_config jsonb not null default '{}'::jsonb,
  lighting_config jsonb not null default '{}'::jsonb,
  annotations jsonb not null default '[]'::jsonb,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_scene_models_updated_at
  before update on public.scene_models
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Digital Bookstore, PayPal Orders & Entitlements
-- ---------------------------------------------------------------------------
create table if not exists public.bookstore_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'USD',
  product_type text not null default 'ebook_pdf' check (product_type in ('ebook_pdf', 'ebook_epub', 'bundle', 'monograph')),
  asset_storage_path text,
  preview_image_path text,
  linked_publication_id uuid references public.publications(id) on delete set null,
  linked_collection_id uuid references public.collections(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_bookstore_products_updated_at
  before update on public.bookstore_products
  for each row execute function public.set_updated_at();

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  customer_email text not null,
  paypal_order_id text unique,
  paypal_capture_id text,
  amount_total_cents integer not null check (amount_total_cents >= 0),
  currency text not null default 'USD',
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded', 'failed')),
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.bookstore_products(id) on delete restrict,
  unit_price_cents integer not null check (unit_price_cents >= 0)
);

create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  email text not null,
  product_id uuid not null references public.bookstore_products(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  download_count integer not null default 0,
  granted_at timestamptz not null default now(),
  unique (order_id, product_id)
);

-- ---------------------------------------------------------------------------
-- 6. Reader Engagement, Newsletter & Analytics
-- ---------------------------------------------------------------------------
create table if not exists public.bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  publication_id uuid not null references public.publications(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, publication_id)
);

create table if not exists public.reader_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  publication_id uuid not null references public.publications(id) on delete cascade,
  anchor_ref text not null default '',
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_reader_notes_updated_at
  before update on public.reader_notes
  for each row execute function public.set_updated_at();

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null default 'subscribed' check (status in ('pending', 'subscribed', 'unsubscribed')),
  source text not null default 'web',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_newsletter_subscribers_updated_at
  before update on public.newsletter_subscribers
  for each row execute function public.set_updated_at();

create table if not exists public.newsletter_issues (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  body_markdown text not null default '',
  status text not null default 'draft' check (status in ('draft', 'sent')),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_newsletter_issues_updated_at
  before update on public.newsletter_issues
  for each row execute function public.set_updated_at();

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  path text not null,
  entity_type text,
  entity_id uuid,
  environment_mode text,
  session_hash text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_created_at
  on public.analytics_events (created_at desc);
create index if not exists idx_analytics_events_type_path
  on public.analytics_events (event_type, path);
