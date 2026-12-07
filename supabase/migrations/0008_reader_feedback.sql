-- Reader and visitor feedback with explicit admin moderation.
create table if not exists public.reader_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  display_name text not null default 'Reader',
  message text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  moderated_at timestamptz,
  moderated_by uuid references public.profiles(id) on delete set null,
  constraint reader_feedback_display_name_length
    check (char_length(btrim(display_name)) between 1 and 80),
  constraint reader_feedback_message_length
    check (char_length(btrim(message)) between 10 and 1200)
);

create index if not exists reader_feedback_status_created_at_idx
  on public.reader_feedback (status, created_at desc);

create trigger trg_reader_feedback_updated_at
  before update on public.reader_feedback
  for each row execute function public.set_updated_at();

alter table public.reader_feedback enable row level security;

grant select, insert, update on public.reader_feedback to authenticated;
grant select, insert on public.reader_feedback to anon;

drop policy if exists "Public can view approved reader feedback" on public.reader_feedback;
create policy "Public can view approved reader feedback"
  on public.reader_feedback for select
  using (status = 'approved');

drop policy if exists "Visitors can submit pending feedback" on public.reader_feedback;
create policy "Visitors can submit pending feedback"
  on public.reader_feedback for insert
  with check (
    status = 'pending'
    and user_id is not distinct from auth.uid()
    and moderated_at is null
    and moderated_by is null
  );

drop policy if exists "Admins can view all reader feedback" on public.reader_feedback;
create policy "Admins can view all reader feedback"
  on public.reader_feedback for select
  using (public.is_admin());

drop policy if exists "Admins can moderate reader feedback" on public.reader_feedback;
create policy "Admins can moderate reader feedback"
  on public.reader_feedback for update
  using (public.is_admin())
  with check (public.is_admin());
