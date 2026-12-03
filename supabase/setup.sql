-- ===================================================================
--  vhe & she: Supabase setup (free plan)
--  Paste this whole file into Supabase → SQL Editor → New query → Run.
--  Safe to run more than once.
-- ===================================================================

-- 1. Each customer's saved data (wishlist, saved looks, addresses, sizes, preferences)
create table if not exists public.customer_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  wishlist   jsonb not null default '[]'::jsonb,
  looks      jsonb not null default '[]'::jsonb,
  addresses  jsonb not null default '[]'::jsonb,
  sizes      jsonb not null default '{}'::jsonb,
  prefs      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.customer_data enable row level security;

drop policy if exists "customers read own data"   on public.customer_data;
drop policy if exists "customers create own data" on public.customer_data;
drop policy if exists "customers update own data" on public.customer_data;
create policy "customers read own data"   on public.customer_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "customers create own data" on public.customer_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "customers update own data" on public.customer_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 2. Pickup reservations. Guests and members can send them; members can see and cancel their own.
--    The boutique manages them in Table Editor → reservations (change status to 'ready' / 'picked-up').
create table if not exists public.reservations (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  name       text not null,
  phone      text not null default '',
  email      text,
  items      jsonb not null,
  total      numeric(10,2) not null,
  status     text not null default 'requested' check (status in ('requested', 'ready', 'picked-up', 'cancelled')),
  store_note text
);
alter table public.reservations enable row level security;

drop policy if exists "anyone can send a reservation"     on public.reservations;
drop policy if exists "customers read own reservations"   on public.reservations;
drop policy if exists "customers cancel own reservations" on public.reservations;
create policy "anyone can send a reservation" on public.reservations for insert to anon, authenticated
  with check (status = 'requested' and (user_id is null or user_id = (select auth.uid())) and jsonb_array_length(items) between 1 and 50);
create policy "customers read own reservations" on public.reservations for select to authenticated
  using (user_id = (select auth.uid()));
create policy "customers cancel own reservations" on public.reservations for update to authenticated
  using (user_id = (select auth.uid()) and status = 'requested')
  with check (user_id = (select auth.uid()) and status = 'cancelled');

-- 3. Newsletter sign-ups (write-only from the website)
create table if not exists public.newsletter (
  id         bigint generated always as identity primary key,
  email      text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now()
);
alter table public.newsletter enable row level security;
drop policy if exists "anyone can join the newsletter" on public.newsletter;
create policy "anyone can join the newsletter" on public.newsletter for insert to anon, authenticated with check (true);

-- 4. "Ask us for this look" requests from the Design studio (write-only from the website)
create table if not exists public.look_requests (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id    uuid references auth.users (id) on delete set null,
  name       text not null,
  phone      text not null,
  design     text not null,
  closest    text
);
alter table public.look_requests enable row level security;
drop policy if exists "anyone can send a design request" on public.look_requests;
create policy "anyone can send a design request" on public.look_requests for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

-- 5. Let signed-in customers delete their own account from the website
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 6. Explicit API access (row level security above still decides which rows each person can touch)
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.customer_data to authenticated;
grant select, insert, update on public.reservations  to authenticated;
grant insert                 on public.reservations  to anon;
grant insert                 on public.newsletter    to anon, authenticated;
grant insert                 on public.look_requests to anon, authenticated;
grant usage on all sequences in schema public to anon, authenticated;
