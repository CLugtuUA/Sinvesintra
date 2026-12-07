-- Stage 2: Row-Level Security Policies

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Enable RLS across all tables
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.publication_types enable row level security;
alter table public.categories enable row level security;
alter table public.collections enable row level security;
alter table public.publications enable row level security;
alter table public.publication_categories enable row level security;
alter table public.collection_items enable row level security;
alter table public.visual_series enable row level security;
alter table public.visual_works enable row level security;
alter table public.scene_models enable row level security;
alter table public.bookstore_products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.entitlements enable row level security;
alter table public.bookmarks enable row level security;
alter table public.reader_notes enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_issues enable row level security;
alter table public.analytics_events enable row level security;

-- Profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Site Settings
create policy "Public can read site settings"
  on public.site_settings for select
  using (true);

create policy "Admins manage site settings"
  on public.site_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- Publication Types & Categories
create policy "Public can read publication types"
  on public.publication_types for select
  using (true);

create policy "Admins manage publication types"
  on public.publication_types for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public can read categories"
  on public.categories for select
  using (true);

create policy "Admins manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- Collections
create policy "Public can read published collections"
  on public.collections for select
  using (status = 'published' or public.is_admin());

create policy "Admins manage collections"
  on public.collections for all
  using (public.is_admin())
  with check (public.is_admin());

-- Publications
create policy "Public can read accessible published publications"
  on public.publications for select
  using (
    public.is_admin()
    or (
      status = 'published'
      and (
        access_level = 'free'
        or (access_level = 'account' and auth.uid() is not null)
        or (
          access_level = 'paid'
          and exists (
            select 1
            from public.entitlements e
            join public.bookstore_products p on p.id = e.product_id
            where p.linked_publication_id = publications.id
              and e.user_id = auth.uid()
          )
        )
      )
    )
  );

create policy "Admins manage publications"
  on public.publications for all
  using (public.is_admin())
  with check (public.is_admin());

-- Junction tables
create policy "Public can read publication categories"
  on public.publication_categories for select
  using (true);

create policy "Admins manage publication categories"
  on public.publication_categories for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public can read collection items"
  on public.collection_items for select
  using (true);

create policy "Admins manage collection items"
  on public.collection_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- Visual Archive
create policy "Public can read published visual series"
  on public.visual_series for select
  using (status = 'published' or public.is_admin());

create policy "Admins manage visual series"
  on public.visual_series for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public can read published visual works"
  on public.visual_works for select
  using (status = 'published' or public.is_admin());

create policy "Admins manage visual works"
  on public.visual_works for all
  using (public.is_admin())
  with check (public.is_admin());

-- 3D Scene Models
create policy "Public can read active scene models"
  on public.scene_models for select
  using (is_active = true or public.is_admin());

create policy "Admins manage scene models"
  on public.scene_models for all
  using (public.is_admin())
  with check (public.is_admin());

-- Bookstore Products
create policy "Public can read published bookstore products"
  on public.bookstore_products for select
  using (status = 'published' or public.is_admin());

create policy "Admins manage bookstore products"
  on public.bookstore_products for all
  using (public.is_admin())
  with check (public.is_admin());

-- Orders, Order Items & Entitlements
create policy "Users can view own orders"
  on public.orders for select
  using (user_id = auth.uid() or public.is_admin());

create policy "Admins manage orders"
  on public.orders for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Users can view own order items"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (o.user_id = auth.uid() or public.is_admin())
    )
  );

create policy "Admins manage order items"
  on public.order_items for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Users can view own entitlements"
  on public.entitlements for select
  using (user_id = auth.uid() or public.is_admin());

create policy "Admins manage entitlements"
  on public.entitlements for all
  using (public.is_admin())
  with check (public.is_admin());

-- Bookmarks & Reader Notes
create policy "Users manage own bookmarks"
  on public.bookmarks for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users manage own reader notes"
  on public.reader_notes for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Newsletter
create policy "Public can subscribe to newsletter"
  on public.newsletter_subscribers for insert
  with check (status in ('pending', 'subscribed'));

create policy "Admins manage newsletter subscribers"
  on public.newsletter_subscribers for select
  using (public.is_admin());

create policy "Admins update newsletter subscribers"
  on public.newsletter_subscribers for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete newsletter subscribers"
  on public.newsletter_subscribers for delete
  using (public.is_admin());

create policy "Admins manage newsletter issues"
  on public.newsletter_issues for all
  using (public.is_admin())
  with check (public.is_admin());

-- Analytics
create policy "Public can insert analytics events"
  on public.analytics_events for insert
  with check (true);

create policy "Admins can read analytics events"
  on public.analytics_events for select
  using (public.is_admin());
