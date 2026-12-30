-- Kütüphanem ortak kitap kataloğu
-- Supabase SQL Editor'da bir kez çalıştırın.
create table if not exists public.public_book_catalog (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null default '',
  isbn text,
  page_count integer,
  publisher text,
  published_date text,
  description text,
  cover_url text,
  source text,
  source_id text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint public_book_catalog_page_count_positive check (page_count is null or page_count > 0)
);
drop index if exists public.public_book_catalog_isbn_unique;
create unique index public_book_catalog_isbn_unique
  on public.public_book_catalog(isbn);
create index if not exists public_book_catalog_title_search
  on public.public_book_catalog using gin (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(author,'')));
alter table public.public_book_catalog enable row level security;
drop policy if exists "Public catalog is readable by everyone" on public.public_book_catalog;
create policy "Public catalog is readable by everyone"
  on public.public_book_catalog for select using (true);
drop policy if exists "Authenticated users can add catalog records" on public.public_book_catalog;
create policy "Authenticated users can add catalog records"
  on public.public_book_catalog for insert to authenticated
  with check (created_by = auth.uid());
drop policy if exists "Contributors can update their own catalog records" on public.public_book_catalog;
create policy "Contributors can update their own catalog records"
  on public.public_book_catalog for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());
grant select on public.public_book_catalog to anon, authenticated;
grant insert, update on public.public_book_catalog to authenticated;
