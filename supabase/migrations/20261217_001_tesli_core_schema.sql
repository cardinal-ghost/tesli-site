-- Tesli — core schema (already applied to Supabase project cavtpmhwjtfemllegdum on 2026-12-17).
-- Kept here as a record. Tables: admins, clients, orders, products, settings, audit_log.
-- Roles: main (everything) · support (permissions chosen by main) · staff (orders, status only).

create schema if not exists private;

create table public.admins (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  role        text not null check (role in ('main','support','staff')),
  permissions text[] not null default '{}'
              check (permissions <@ array['orders','clients','menu','reports']::text[]),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.clients (
  id            bigint generated always as identity primary key,
  name          text not null,
  phone         text not null unique,
  address       text,
  admin_note    text,
  orders_count  int not null default 0,
  total_spent   numeric(10,2) not null default 0,
  last_order_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.orders (
  id             bigint generated always as identity primary key,
  client_id      bigint references public.clients(id) on delete set null,
  customer_name  text not null,
  customer_phone text not null,
  method         text not null check (method in ('pickup','delivery')),
  address        text,
  note           text,
  lang           text,
  items          jsonb not null,
  total          numeric(10,2) not null,
  status         text not null default 'new'
                 check (status in ('new','preparing','ready','done','cancelled')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index orders_client_id_idx  on public.orders(client_id);
create index orders_created_at_idx on public.orders(created_at desc);
create index orders_status_idx     on public.orders(status);
create index orders_phone_time_idx on public.orders(customer_phone, created_at);

create table public.products (
  id          text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  kind        text not null check (kind in ('drink','bean')),
  tag         text check (tag in ('black','milk','cold')),
  price       numeric(10,2) check (price >= 0),
  prices      jsonb,
  roast       smallint check (roast between 1 and 4),
  process     text check (process in ('washed','natural','honey')),
  tone        text,
  label_no    text,
  name        jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  region      jsonb not null default '{}'::jsonb,
  notes       jsonb not null default '{}'::jsonb,
  sort        int not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check ((kind = 'drink' and price is not null) or (kind = 'bean' and prices is not null))
);

create table public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor       uuid,
  actor_email text,
  action      text not null,
  table_name  text not null,
  row_id      text,
  details     jsonb,
  created_at  timestamptz not null default now()
);
create index audit_log_created_at_idx on public.audit_log(created_at desc);

-- helpers (private schema is not exposed by the API)
create or replace function private.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select a.role from public.admins a where a.user_id = (select auth.uid()) and a.active
$$;

create or replace function private.is_main() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select a.role = 'main' from public.admins a
                   where a.user_id = (select auth.uid()) and a.active), false)
$$;

create or replace function private.has_perm(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case a.role
             when 'main'  then true
             when 'staff' then p = 'orders'
             else p = any(a.permissions)
           end
    from public.admins a where a.user_id = (select auth.uid()) and a.active), false)
$$;

revoke all on function private.my_role(), private.is_main(), private.has_perm(text) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.my_role(), private.is_main(), private.has_perm(text) to anon, authenticated;

create or replace function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create trigger admins_touch   before update on public.admins   for each row execute function private.touch_updated_at();
create trigger clients_touch  before update on public.clients  for each row execute function private.touch_updated_at();
create trigger orders_touch   before update on public.orders   for each row execute function private.touch_updated_at();
create trigger products_touch before update on public.products for each row execute function private.touch_updated_at();
create trigger settings_touch before update on public.settings for each row execute function private.touch_updated_at();

create or replace function private.orders_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if private.my_role() = 'staff' and
     (new.customer_name, new.customer_phone, new.method, new.address, new.note, new.items, new.total, new.client_id)
     is distinct from
     (old.customer_name, old.customer_phone, old.method, old.address, old.note, old.items, old.total, old.client_id) then
    raise exception 'Staff can only change the order status';
  end if;
  return new;
end $$;
create trigger orders_guard before update on public.orders for each row execute function private.orders_guard();

create or replace function private.admins_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'main' and old.active
     and (tg_op = 'DELETE' or new.role <> 'main' or not new.active)
     and not exists (select 1 from public.admins a
                     where a.role = 'main' and a.active and a.user_id <> old.user_id) then
    raise exception 'There must always be at least one active main admin';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger admins_guard before update or delete on public.admins for each row execute function private.admins_guard();

create or replace function private.refresh_client(cid bigint) returns void
language sql security definer set search_path = '' as $$
  update public.clients c set
    orders_count  = s.cnt,
    total_spent   = s.spent,
    last_order_at = s.last_at
  from (select count(*)::int cnt, coalesce(sum(total),0) spent, max(created_at) last_at
        from public.orders where client_id = cid and status <> 'cancelled') s
  where c.id = cid
$$;

create or replace function private.orders_client_stats() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('UPDATE','DELETE') and old.client_id is not null then perform private.refresh_client(old.client_id); end if;
  if tg_op in ('INSERT','UPDATE') and new.client_id is not null then perform private.refresh_client(new.client_id); end if;
  return null;
end $$;
create trigger orders_client_stats after insert or update or delete on public.orders
  for each row execute function private.orders_client_stats();

create or replace function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_row jsonb := coalesce(v_new, v_old);
  v_details jsonb;
begin
  if v_uid is null then return null; end if;
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(k, v) into v_details
    from jsonb_each(v_new) as e(k, v)
    where k not in ('updated_at') and (v_old -> k) is distinct from v;
    if v_details is null then return null; end if;
  else
    v_details := v_row;
  end if;
  insert into public.audit_log(actor, actor_email, action, table_name, row_id, details)
  values (v_uid, (select email from public.admins where user_id = v_uid),
          lower(tg_op), tg_table_name,
          coalesce(v_row->>'id', v_row->>'key', v_row->>'user_id'), v_details);
  return null;
end $$;

create trigger audit_admins   after insert or update or delete on public.admins   for each row execute function private.audit();
create trigger audit_clients  after insert or update or delete on public.clients  for each row execute function private.audit();
create trigger audit_orders   after update or delete           on public.orders   for each row execute function private.audit();
create trigger audit_products after insert or update or delete on public.products for each row execute function private.audit();
create trigger audit_settings after insert or update or delete on public.settings for each row execute function private.audit();

-- row level security
alter table public.admins    enable row level security;
alter table public.clients   enable row level security;
alter table public.orders    enable row level security;
alter table public.products  enable row level security;
alter table public.settings  enable row level security;
alter table public.audit_log enable row level security;

create policy admins_select on public.admins for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_main()));
create policy admins_insert on public.admins for insert to authenticated with check ((select private.is_main()));
create policy admins_update on public.admins for update to authenticated
  using ((select private.is_main())) with check ((select private.is_main()));
create policy admins_delete on public.admins for delete to authenticated using ((select private.is_main()));

create policy clients_select on public.clients for select to authenticated using ((select private.has_perm('clients')));
create policy clients_insert on public.clients for insert to authenticated with check ((select private.has_perm('clients')));
create policy clients_update on public.clients for update to authenticated
  using ((select private.has_perm('clients'))) with check ((select private.has_perm('clients')));
create policy clients_delete on public.clients for delete to authenticated using ((select private.is_main()));

create policy orders_select on public.orders for select to authenticated using ((select private.has_perm('orders')));
create policy orders_update on public.orders for update to authenticated
  using ((select private.has_perm('orders'))) with check ((select private.has_perm('orders')));
create policy orders_delete on public.orders for delete to authenticated using ((select private.is_main()));

create policy products_select_public on public.products for select to anon using (active);
create policy products_select_auth on public.products for select to authenticated
  using (active or (select private.has_perm('menu')));
create policy products_insert on public.products for insert to authenticated with check ((select private.has_perm('menu')));
create policy products_update on public.products for update to authenticated
  using ((select private.has_perm('menu'))) with check ((select private.has_perm('menu')));
create policy products_delete on public.products for delete to authenticated using ((select private.has_perm('menu')));

create policy settings_select on public.settings for select to anon, authenticated using (true);
create policy settings_insert on public.settings for insert to authenticated with check ((select private.has_perm('reports')));
create policy settings_update on public.settings for update to authenticated
  using ((select private.has_perm('reports'))) with check ((select private.has_perm('reports')));

create policy audit_select on public.audit_log for select to authenticated using ((select private.is_main()));

-- public RPC used by the website cart (prices are re-checked on the server)
create or replace function public.place_order(
  p_name text, p_phone text, p_method text, p_address text,
  p_note text, p_lang text, p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text; v_client bigint; v_order bigint;
  v_total numeric := 0; v_items jsonb := '[]'::jsonb;
  it jsonb; prod public.products%rowtype; v_unit numeric; v_qty int; v_grind text; v_label text;
begin
  p_name    := btrim(coalesce(p_name, ''));
  p_address := nullif(btrim(coalesce(p_address, '')), '');
  p_note    := nullif(btrim(coalesce(p_note, '')), '');
  v_phone   := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');

  if length(p_name) < 1 or length(p_name) > 80 then raise exception 'invalid_name'; end if;
  if length(regexp_replace(v_phone, '\D', '', 'g')) < 7 or length(v_phone) > 20 then raise exception 'invalid_phone'; end if;
  if p_method is null or p_method not in ('pickup','delivery') then raise exception 'invalid_method'; end if;
  if p_method = 'delivery' and (p_address is null or length(p_address) < 3) then raise exception 'address_required'; end if;
  if length(coalesce(p_address,'')) > 300 or length(coalesce(p_note,'')) > 500 then raise exception 'text_too_long'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then raise exception 'invalid_items'; end if;
  if coalesce(p_lang,'en') not in ('en','az','ru','ka') then p_lang := 'en'; end if;

  if (select count(*) from public.orders o
      where o.customer_phone = v_phone and o.created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'too_many_orders';
  end if;

  for it in select * from jsonb_array_elements(p_items) loop
    select * into prod from public.products p where p.id = it->>'id' and p.active;
    if not found then raise exception 'unknown_product'; end if;
    v_qty := (it->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 50 then raise exception 'invalid_qty'; end if;

    if prod.kind = 'drink' then
      v_unit := prod.price; v_grind := null; v_label := prod.name->>'en';
    else
      v_unit := (prod.prices ->> (it->>'size'))::numeric;
      if v_unit is null then raise exception 'invalid_size'; end if;
      v_grind := coalesce(it->>'grind', 'whole');
      if v_grind not in ('whole','espresso','filter') then raise exception 'invalid_grind'; end if;
      v_label := concat_ws(' · ', prod.name->>'en', prod.region->>'en');
    end if;

    v_total := v_total + v_unit * v_qty;
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'id', prod.id, 'kind', prod.kind, 'name', v_label,
      'size', case when prod.kind = 'bean' then (it->>'size')::int end,
      'grind', v_grind, 'qty', v_qty, 'unit_price', v_unit, 'line_total', v_unit * v_qty));
  end loop;

  insert into public.clients(name, phone, address)
  values (p_name, v_phone, p_address)
  on conflict (phone) do update set address = coalesce(public.clients.address, excluded.address)
  returning id into v_client;

  insert into public.orders(client_id, customer_name, customer_phone, method, address, note, lang, items, total)
  values (v_client, p_name, v_phone, p_method, p_address, p_note, p_lang, v_items, v_total)
  returning id into v_order;

  return jsonb_build_object('order_id', v_order, 'total', v_total);
end $$;

revoke all on function public.place_order(text,text,text,text,text,text,jsonb) from public;
grant execute on function public.place_order(text,text,text,text,text,text,jsonb) to anon, authenticated;

-- reports RPC (needs 'reports' permission)
create or replace function public.sales_report(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if not private.has_perm('reports') then raise exception 'not_allowed'; end if;
  with o as (
    select * from public.orders
    where created_at >= p_from and created_at < (p_to + 1) and status <> 'cancelled'
  )
  select jsonb_build_object(
    'orders',   (select count(*) from o),
    'revenue',  (select coalesce(sum(total),0) from o),
    'avg',      (select coalesce(round(avg(total),2),0) from o),
    'cancelled',(select count(*) from public.orders where created_at >= p_from and created_at < (p_to + 1) and status = 'cancelled'),
    'new_clients', (select count(*) from public.clients where created_at >= p_from and created_at < (p_to + 1)),
    'by_day', coalesce((select jsonb_agg(d order by d.day) from (
        select (created_at at time zone 'Asia/Tbilisi')::date as day, count(*) as orders, sum(total) as revenue
        from o group by 1) d), '[]'::jsonb),
    'top_items', coalesce((select jsonb_agg(t order by t.revenue desc) from (
        select i->>'name' as name, sum((i->>'qty')::int) as qty, sum((i->>'line_total')::numeric) as revenue
        from o, jsonb_array_elements(o.items) i group by 1 order by 3 desc limit 10) t), '[]'::jsonb),
    'by_method', coalesce((select jsonb_object_agg(method, n) from (select method, count(*) n from o group by 1) m), '{}'::jsonb)
  ) into r;
  return r;
end $$;

revoke all on function public.sales_report(date, date) from public;
revoke execute on function public.sales_report(date, date) from anon;
grant execute on function public.sales_report(date, date) to authenticated;

alter publication supabase_realtime add table public.orders;

-- Seed data (menu, beans, site settings) was loaded by a second migration:
-- tesli_seed_menu_settings — same content as js/data.js and js/i18n.js.
