-- ===================================================================
--  vhe & she: store dashboard + live catalogue (free plan)
--  Run AFTER setup.sql: Supabase → SQL Editor → New query → paste → Run.
--  Safe to run more than once.
--
--  BEFORE RUNNING: replace owner@example.com in section 1 with the email
--  address the owner signs in with on the website.
-- ===================================================================

-- 1. Who can open /admin. Add one row per staff member.
create table if not exists public.store_admins (
  email      text primary key,
  added_at   timestamptz not null default now()
);
alter table public.store_admins enable row level security;  -- no policies: invisible to the website

insert into public.store_admins (email) values ('owner@example.com')   -- ← change this
on conflict (email) do nothing;

-- true when the signed-in person has a confirmed email that is on the staff list
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    join public.store_admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 2. Staff manage every reservation
alter table public.reservations add column if not exists updated_at timestamptz not null default now();

drop policy if exists "staff read all reservations"   on public.reservations;
drop policy if exists "staff update all reservations" on public.reservations;
create policy "staff read all reservations"   on public.reservations for select to authenticated using ((select public.is_admin()));
create policy "staff update all reservations" on public.reservations for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- 3. Staff read newsletter sign-ups and design requests
drop policy if exists "staff read newsletter"      on public.newsletter;
drop policy if exists "staff delete newsletter"    on public.newsletter;
drop policy if exists "staff read look requests"   on public.look_requests;
drop policy if exists "staff delete look requests" on public.look_requests;
create policy "staff read newsletter"      on public.newsletter    for select to authenticated using ((select public.is_admin()));
create policy "staff delete newsletter"    on public.newsletter    for delete to authenticated using ((select public.is_admin()));
create policy "staff read look requests"   on public.look_requests for select to authenticated using ((select public.is_admin()));
create policy "staff delete look requests" on public.look_requests for delete to authenticated using ((select public.is_admin()));

alter table public.look_requests add column if not exists handled boolean not null default false;
drop policy if exists "staff update look requests" on public.look_requests;
create policy "staff update look requests" on public.look_requests for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- 4. The live catalogue. Everyone can read it; only staff can change it.
create table if not exists public.products (
  slug        text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null,
  price       numeric(10,2) not null check (price >= 0),
  category    text not null check (category in ('Midi', 'Maxi', 'Mini', 'Evening', 'Outerwear')),
  occasion    text not null check (occasion in ('everyday', 'date-night', 'evening')),
  colour      text not null default '',
  img         text not null,
  gallery     text[] not null default '{}',
  alt         text not null default '',
  is_new      boolean not null default false,
  description text not null default '',
  details     text[] not null default '{}',
  model       jsonb not null,
  outer_model jsonb,
  vibe        text[] not null default '{}',
  tone        text[] not null default '{}',
  sold_out    text[] not null default '{}',
  hidden      boolean not null default false,
  sort        integer not null default 0,
  updated_at  timestamptz not null default now()
);
alter table public.products enable row level security;

drop policy if exists "anyone reads the catalogue" on public.products;
drop policy if exists "staff add products"         on public.products;
drop policy if exists "staff edit products"        on public.products;
drop policy if exists "staff remove products"      on public.products;
create policy "anyone reads the catalogue" on public.products for select to anon, authenticated using (true);
create policy "staff add products"    on public.products for insert to authenticated with check ((select public.is_admin()));
create policy "staff edit products"   on public.products for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "staff remove products" on public.products for delete to authenticated using ((select public.is_admin()));

-- 5. Product photos (public bucket; only staff can upload or delete)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 8388608, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "staff upload product photos" on storage.objects;
drop policy if exists "staff update product photos" on storage.objects;
drop policy if exists "staff delete product photos" on storage.objects;
create policy "staff upload product photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-photos' and (select public.is_admin()));
create policy "staff update product photos" on storage.objects for update to authenticated
  using (bucket_id = 'product-photos' and (select public.is_admin()));
create policy "staff delete product photos" on storage.objects for delete to authenticated
  using (bucket_id = 'product-photos' and (select public.is_admin()));

-- 6. API access (row level security above still decides who can do what)
grant select                         on public.products      to anon, authenticated;
grant insert, update, delete         on public.products      to authenticated;
grant select, update                 on public.reservations  to authenticated;
grant select, delete                 on public.newsletter    to authenticated;
grant select, update, delete         on public.look_requests to authenticated;
