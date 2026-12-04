-- AI Learner v12: shared knowledge with moderation-first publishing.
-- Run this in Supabase SQL Editor. Never put a service_role key in the app.
create extension if not exists pgcrypto;

create table if not exists public.shared_knowledge (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (char_length(topic) between 1 and 180),
  content text not null check (char_length(content) between 12 and 1800),
  confidence numeric(4,3) not null default 0.700 check (confidence >= 0 and confidence <= 1),
  review_count integer not null default 1 check (review_count between 1 and 20),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  content_hash text generated always as (md5(lower(trim(content)))) stored,
  created_at timestamptz not null default now()
);

create unique index if not exists shared_knowledge_content_hash_uq
  on public.shared_knowledge(content_hash);
create index if not exists shared_knowledge_status_created_idx
  on public.shared_knowledge(status, created_at desc);

alter table public.shared_knowledge enable row level security;
revoke all on public.shared_knowledge from anon, authenticated;
grant select, insert on public.shared_knowledge to anon, authenticated;

-- Everyone can read only approved facts.
drop policy if exists "read approved shared knowledge" on public.shared_knowledge;
create policy "read approved shared knowledge"
  on public.shared_knowledge for select
  to anon, authenticated
  using (status = 'approved');

-- Anyone using the public app key may submit only pending facts.
-- They cannot approve, edit, or delete anything.
drop policy if exists "submit pending knowledge only" on public.shared_knowledge;
create policy "submit pending knowledge only"
  on public.shared_knowledge for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and char_length(topic) between 1 and 180
    and char_length(content) between 12 and 1800
    and confidence >= 0 and confidence <= 1
    and review_count between 1 and 20
  );

-- Moderation: approve/reject rows manually from Supabase Dashboard using an owner/admin account.
-- Do not add public UPDATE/DELETE policies.

-- ===== v16: shared code library (moderation-first). Safe to re-run. =====
create table if not exists public.shared_code (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  filename text not null check (char_length(filename) between 1 and 80),
  language text not null default 'txt' check (char_length(language) between 1 and 20),
  content text not null check (char_length(content) between 20 and 20000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  content_hash text generated always as (md5(content)) stored,
  created_at timestamptz not null default now()
);
create unique index if not exists shared_code_content_hash_uq on public.shared_code(content_hash);
create index if not exists shared_code_status_created_idx on public.shared_code(status, created_at desc);
alter table public.shared_code enable row level security;
revoke all on public.shared_code from anon, authenticated;
grant select, insert on public.shared_code to anon, authenticated;

drop policy if exists "read approved shared code" on public.shared_code;
create policy "read approved shared code"
  on public.shared_code for select to anon, authenticated
  using (status = 'approved');

drop policy if exists "submit pending code only" on public.shared_code;
create policy "submit pending code only"
  on public.shared_code for insert to anon, authenticated
  with check (
    status = 'pending'
    and char_length(title) between 1 and 120
    and char_length(filename) between 1 and 80
    and char_length(language) between 1 and 20
    and char_length(content) between 20 and 20000
  );
-- Approve: set status='approved' from the Supabase dashboard (owner only). No public UPDATE/DELETE.
