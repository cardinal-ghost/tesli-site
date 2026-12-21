-- Tesli — registered customers via Google sign-in
-- (already applied to Supabase project cavtpmhwjtfemllegdum on 2026-12-18; kept as a record)

create table public.customers (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text,
  full_name       text check (char_length(full_name) <= 80),
  avatar_url      text,
  phone           text check (char_length(phone) <= 20),
  address         text check (char_length(address) <= 300),
  lang            text check (lang in ('en','az','ru','ka')),
  provider        text,
  client_id       bigint references public.clients(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  last_sign_in_at timestamptz
);
create index customers_client_id_idx on public.customers(client_id);

alter table public.orders add column customer_id uuid references public.customers(id) on delete set null;
create index orders_customer_id_idx on public.orders(customer_id);

create trigger customers_touch before update on public.customers for each row execute function private.touch_updated_at();
create trigger audit_customers after update or delete on public.customers for each row execute function private.audit();

-- profile row is created automatically on Google sign-up (admin email/password accounts are skipped)
create or replace function private.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.raw_app_meta_data->>'provider', 'email') = 'email' then return new; end if;
  insert into public.customers (id, email, full_name, avatar_url, provider, last_sign_in_at)
  values (new.id, new.email,
          left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'), 80),
          coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
          new.raw_app_meta_data->>'provider', new.last_sign_in_at)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_auth_user();

create or replace function private.handle_auth_user_signin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.customers set last_sign_in_at = new.last_sign_in_at, email = new.email where id = new.id;
  return new;
end $$;
create trigger on_auth_user_signin after update of last_sign_in_at on auth.users
  for each row when (new.last_sign_in_at is distinct from old.last_sign_in_at)
  execute function private.handle_auth_user_signin();

alter table public.customers enable row level security;
create policy customers_select on public.customers for select to authenticated
  using (id = (select auth.uid()) or (select private.has_perm('clients')));
create policy customers_insert_self on public.customers for insert to authenticated
  with check (id = (select auth.uid()) and client_id is null);
create policy customers_update on public.customers for update to authenticated
  using (id = (select auth.uid()) or (select private.has_perm('clients')))
  with check (id = (select auth.uid()) or (select private.has_perm('clients')));
create policy customers_delete on public.customers for delete to authenticated
  using ((select private.is_main()));

revoke update on public.customers from anon, authenticated;
grant update (full_name, phone, address, lang) on public.customers to authenticated;
revoke all on public.customers from anon;

create policy orders_select_own on public.orders for select to authenticated
  using (customer_id = (select auth.uid()));

-- public.place_order was replaced: same checks as before, plus
--   v_cust := auth.uid(); if that user has a customers row, the order gets customer_id
--   and the customer is linked to the client record (phone/address/name filled if empty).
revoke all on function private.handle_new_auth_user(), private.handle_auth_user_signin() from public, anon, authenticated;
