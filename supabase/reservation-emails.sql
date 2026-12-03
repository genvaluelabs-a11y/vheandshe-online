-- ===================================================================
--  vhe & she: reservation emails
--  Run AFTER store-dashboard.sql and after deploying the
--  "reservation-email" Edge Function (see SETUP-STORE.md, step 4).
--  Replace PASTE-THE-SAME-HOOK_SECRET-HERE below, then Run.
-- ===================================================================
create extension if not exists pg_net;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;  -- never reachable from the website
create table if not exists private.email_hook (id int primary key default 1 check (id = 1), url text not null, secret text not null);
insert into private.email_hook (url, secret)
values ('https://zqalfmkkzpecwfcylcqi.supabase.co/functions/v1/reservation-email', 'PASTE-THE-SAME-HOOK_SECRET-HERE')
on conflict (id) do update set url = excluded.url, secret = excluded.secret;

create or replace function private.notify_reservation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare h record;
begin
  select url, secret into h from private.email_hook where id = 1;
  if h.url is null then return new; end if;
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.status is distinct from old.status) then
    perform net.http_post(
      url     := h.url,
      body    := jsonb_build_object('type', tg_op, 'record', to_jsonb(new), 'old_status', case when tg_op = 'UPDATE' then old.status end),
      headers := jsonb_build_object('content-type', 'application/json', 'x-hook-secret', h.secret)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists reservation_email on public.reservations;
create trigger reservation_email after insert or update of status on public.reservations
for each row execute function private.notify_reservation();
