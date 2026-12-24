-- =====================================================================
--  Tesli — Coffee & seeds · complete Supabase setup (one file)
--  HOW TO USE: Supabase dashboard → your project → SQL Editor → New query
--  → paste this whole file → Run. Run it ONCE, on an empty project.
--  It creates: tables, security rules (RLS), helper functions, triggers,
--  order + report functions, live orders, Google customers, menu + settings.
--  Everything runs in one transaction: if anything fails, nothing is kept.
-- =====================================================================
begin;

create schema if not exists private;

-- ---------- TABLES ----------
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

create table public.orders (
  id             bigint generated always as identity primary key,
  client_id      bigint references public.clients(id) on delete set null,
  customer_id    uuid references public.customers(id) on delete set null,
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
create index orders_client_id_idx   on public.orders(client_id);
create index orders_customer_id_idx on public.orders(customer_id);
create index orders_created_at_idx  on public.orders(created_at desc);
create index orders_status_idx      on public.orders(status);
create index orders_phone_time_idx  on public.orders(customer_phone, created_at);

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

-- ---------- HELPERS (private schema is not exposed by the API) ----------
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

create trigger admins_touch    before update on public.admins    for each row execute function private.touch_updated_at();
create trigger clients_touch   before update on public.clients   for each row execute function private.touch_updated_at();
create trigger customers_touch before update on public.customers for each row execute function private.touch_updated_at();
create trigger orders_touch    before update on public.orders    for each row execute function private.touch_updated_at();
create trigger products_touch  before update on public.products  for each row execute function private.touch_updated_at();
create trigger settings_touch  before update on public.settings  for each row execute function private.touch_updated_at();

-- staff may change only the order status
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

-- there must always be at least one active main admin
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

-- client totals (orders count, money spent, last order)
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

-- activity log (only changes made by signed-in people)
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

create trigger audit_admins    after insert or update or delete on public.admins    for each row execute function private.audit();
create trigger audit_clients   after insert or update or delete on public.clients   for each row execute function private.audit();
create trigger audit_customers after update or delete           on public.customers for each row execute function private.audit();
create trigger audit_orders    after update or delete           on public.orders    for each row execute function private.audit();
create trigger audit_products  after insert or update or delete on public.products  for each row execute function private.audit();
create trigger audit_settings  after insert or update or delete on public.settings  for each row execute function private.audit();

-- ---------- GOOGLE SIGN-UP → customers ----------
create or replace function private.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.raw_app_meta_data->>'provider', 'email') = 'email' then return new; end if; -- admins skipped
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

revoke all on function private.handle_new_auth_user(), private.handle_auth_user_signin() from public, anon, authenticated;

-- ---------- ROW LEVEL SECURITY ----------
alter table public.admins    enable row level security;
alter table public.clients   enable row level security;
alter table public.customers enable row level security;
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

create policy customers_select on public.customers for select to authenticated
  using (id = (select auth.uid()) or (select private.has_perm('clients')));
create policy customers_insert_self on public.customers for insert to authenticated
  with check (id = (select auth.uid()) and client_id is null);
create policy customers_update on public.customers for update to authenticated
  using (id = (select auth.uid()) or (select private.has_perm('clients')))
  with check (id = (select auth.uid()) or (select private.has_perm('clients')));
create policy customers_delete on public.customers for delete to authenticated
  using ((select private.is_main()));

create policy orders_select on public.orders for select to authenticated using ((select private.has_perm('orders')));
create policy orders_select_own on public.orders for select to authenticated
  using (customer_id = (select auth.uid()));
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

-- ---------- TABLE PERMISSIONS (RLS above decides which rows) ----------
revoke all on public.admins, public.clients, public.customers, public.orders,
              public.products, public.settings, public.audit_log from anon, authenticated;
grant select on public.products, public.settings to anon;
grant select, insert, update, delete on public.admins, public.clients, public.orders,
              public.products, public.settings to authenticated;
grant select on public.audit_log to authenticated;
grant select, insert, delete on public.customers to authenticated;
grant update (full_name, phone, address, lang) on public.customers to authenticated; -- not email/links
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------- WEBSITE ORDER (prices re-checked on the server) ----------
create or replace function public.place_order(
  p_name text, p_phone text, p_method text, p_address text,
  p_note text, p_lang text, p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text; v_client bigint; v_order bigint; v_cust uuid;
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

  v_cust := (select auth.uid());
  if v_cust is not null and exists (select 1 from public.customers c where c.id = v_cust) then
    update public.customers c set client_id = v_client,
      phone = coalesce(c.phone, v_phone), address = coalesce(c.address, p_address),
      full_name = coalesce(c.full_name, p_name)
    where c.id = v_cust;
  else
    v_cust := null;
  end if;

  insert into public.orders(client_id, customer_id, customer_name, customer_phone, method, address, note, lang, items, total)
  values (v_client, v_cust, p_name, v_phone, p_method, p_address, p_note, p_lang, v_items, v_total)
  returning id into v_order;

  return jsonb_build_object('order_id', v_order, 'total', v_total);
end $$;

revoke all on function public.place_order(text,text,text,text,text,text,jsonb) from public;
grant execute on function public.place_order(text,text,text,text,text,text,jsonb) to anon, authenticated;

-- ---------- SALES REPORT (needs 'reports' permission) ----------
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

-- ---------- LIVE ORDERS in the admin panel ----------
alter publication supabase_realtime add table public.orders;

-- ---------- MENU, BEANS, SITE INFO ----------
insert into public.products (id, kind, tag, price, sort, name, description) values
('espresso','drink','black',6,10,
 '{"en":"Espresso","az":"Espresso","ru":"Эспрессо","ka":"ესპრესო"}',
 '{"en":"Double shot of today''s house roast.","az":"Bugünkü ev qovurmasından ikiqat şot.","ru":"Двойной шот сегодняшней обжарки.","ka":"დღევანდელი სახლის მოხალული ყავის ორმაგი შოტი."}'),
('americano','drink','black',7,20,
 '{"en":"Americano","az":"Amerikano","ru":"Американо","ka":"ამერიკანო"}',
 '{"en":"Espresso lengthened with hot water. Clean and bright.","az":"İsti su ilə uzadılmış espresso. Təmiz və parlaq.","ru":"Эспрессо с горячей водой. Чистый и яркий вкус.","ka":"ცხელი წყლით გაზავებული ესპრესო. სუფთა და ნათელი."}'),
('cortado','drink','milk',8,30,
 '{"en":"Cortado","az":"Kortado","ru":"Кортадо","ka":"კორტადო"}',
 '{"en":"Espresso cut with a little warm milk.","az":"Az miqdarda isti süd ilə espresso.","ru":"Эспрессо с небольшим количеством тёплого молока.","ka":"ესპრესო ცოტაოდენი თბილი რძით."}'),
('cappuccino','drink','milk',8,40,
 '{"en":"Cappuccino","az":"Kapuçino","ru":"Капучино","ka":"კაპუჩინო"}',
 '{"en":"Espresso, steamed milk and silky foam in equal parts.","az":"Espresso, isti süd və ipək kimi köpük bərabər hissələrdə.","ru":"Эспрессо, молоко и шелковистая пена в равных частях.","ka":"ესპრესო, ათქვეფილი რძე და ნაზი ქაფი თანაბრად."}'),
('flatwhite','drink','milk',9,50,
 '{"en":"Flat white","az":"Flat white","ru":"Флэт уайт","ka":"ფლეტ უაითი"}',
 '{"en":"Double ristretto, thin velvet milk. Stronger than a latte.","az":"İkiqat ristretto, nazik məxməri süd. Lattedən güclü.","ru":"Двойной ристретто и тонкий слой бархатного молока. Крепче латте.","ka":"ორმაგი რისტრეტო, თხელი ხავერდოვანი რძე. ლატეზე ძლიერი."}'),
('latte','drink','milk',9,60,
 '{"en":"Latte","az":"Latte","ru":"Латте","ka":"ლატე"}',
 '{"en":"Espresso with plenty of steamed milk. Soft and round.","az":"Bol isti süd ilə espresso. Yumşaq və dolğun.","ru":"Эспрессо с большим количеством молока. Мягкий и округлый.","ka":"ესპრესო უხვი ათქვეფილი რძით. რბილი და მრგვალი."}'),
('v60','drink','black',10,70,
 '{"en":"V60 pour-over","az":"V60 filtr","ru":"Пуровер V60","ka":"V60 ფილტრი"}',
 '{"en":"Single origin, brewed by hand. Ask for today''s bean.","az":"Tək mənşəli, əl ilə dəmlənir. Bugünkü dənəni soruşun.","ru":"Моносорт, заваренный вручную. Спросите о сегодняшнем зерне.","ka":"ერთი წარმოშობის, ხელით მოდუღებული. იკითხეთ დღევანდელი მარცვალი."}'),
('coldbrew','drink','cold',10,80,
 '{"en":"Cold brew","az":"Soyuq dəmləmə","ru":"Колд брю","ka":"ცივი მოდუღება"}',
 '{"en":"Steeped 18 hours. Smooth, chocolatey, served over ice.","az":"18 saat dəmlənir. Hamar, şokoladlı, buzla təqdim olunur.","ru":"Настаивается 18 часов. Мягкий, шоколадный, со льдом.","ka":"18 საათის დაყენებული. რბილი, შოკოლადისებრი, ყინულით."}'),
('icedlatte','drink','cold',10,90,
 '{"en":"Iced latte","az":"Buzlu latte","ru":"Айс латте","ka":"ცივი ლატე"}',
 '{"en":"Espresso and cold milk over ice.","az":"Buz üzərində espresso və soyuq süd.","ru":"Эспрессо и холодное молоко со льдом.","ka":"ესპრესო და ცივი რძე ყინულზე."}');

insert into public.products (id, kind, prices, roast, process, tone, label_no, sort, name, region, notes) values
('eth-yirg','bean','{"250":42,"1000":145}',1,'washed','#b5532a','01',110,
 '{"en":"Ethiopia","az":"Efiopiya","ru":"Эфиопия","ka":"ეთიოპია"}',
 '{"en":"Yirgacheffe","az":"Yirgacheffe","ru":"Иргачефф","ka":"იირგაჩეფე"}',
 '{"en":["Jasmine","Bergamot","Peach"],"az":["Yasəmən","Berqamot","Şaftalı"],"ru":["Жасмин","Бергамот","Персик"],"ka":["ჟასმინი","ბერგამოტი","ატამი"]}'),
('col-huila','bean','{"250":36,"1000":120}',2,'washed','#8a5a2b','02',120,
 '{"en":"Colombia","az":"Kolumbiya","ru":"Колумбия","ka":"კოლუმბია"}',
 '{"en":"Huila","az":"Huila","ru":"Уила","ka":"უილა"}',
 '{"en":["Caramel","Red apple","Cocoa"],"az":["Karamel","Qırmızı alma","Kakao"],"ru":["Карамель","Красное яблоко","Какао"],"ka":["კარამელი","წითელი ვაშლი","კაკაო"]}'),
('bra-cerr','bean','{"250":32,"1000":105}',3,'natural','#55623f','03',130,
 '{"en":"Brazil","az":"Braziliya","ru":"Бразилия","ka":"ბრაზილია"}',
 '{"en":"Cerrado · house espresso","az":"Cerrado · ev espressosu","ru":"Серрадо · домашний эспрессо","ka":"სერადო · სახლის ესპრესო"}',
 '{"en":["Hazelnut","Milk chocolate","Brown sugar"],"az":["Fındıq","Südlü şokolad","Qəhvəyi şəkər"],"ru":["Фундук","Молочный шоколад","Тростниковый сахар"],"ka":["თხილი","რძიანი შოკოლადი","ყავისფერი შაქარი"]}'),
('ken-nyeri','bean','{"250":45,"1000":155}',1,'washed','#7a2f3a','04',140,
 '{"en":"Kenya","az":"Keniya","ru":"Кения","ka":"კენია"}',
 '{"en":"Nyeri","az":"Nyeri","ru":"Ньери","ka":"ნიერი"}',
 '{"en":["Blackcurrant","Grapefruit","Cane sugar"],"az":["Qara qarağat","Qreypfrut","Qamış şəkəri"],"ru":["Чёрная смородина","Грейпфрут","Тростниковый сахар"],"ka":["შავი მოცხარი","გრეიპფრუტი","ლერწმის შაქარი"]}');

insert into public.settings (key, value) values
('whatsapp',  '"995500000000"'),
('instagram', '"https://instagram.com/"'),
('map_url',   '"https://www.google.com/maps/search/?api=1&query=Tbilisi"'),
('address',   '{"en":"Tbilisi, Georgia — exact address coming soon.","az":"Tbilisi, Gürcüstan — dəqiq ünvan tezliklə.","ru":"Тбилиси, Грузия — точный адрес скоро.","ka":"თბილისი, საქართველო — ზუსტი მისამართი მალე."}'),
('hours_weekdays', '{"en":"Mon–Fri · 08:00–20:00","az":"B.e.–Cümə · 08:00–20:00","ru":"Пн–Пт · 08:00–20:00","ka":"ორშ–პარ · 08:00–20:00"}'),
('hours_weekend',  '{"en":"Sat–Sun · 09:00–21:00","az":"Şənbə–Bazar · 09:00–21:00","ru":"Сб–Вс · 09:00–21:00","ka":"შაბ–კვ · 09:00–21:00"}');

commit;

-- Done. Check: Table Editor should now show admins, clients, customers, orders,
-- products (13 rows), settings (6 rows), audit_log.


-- ============ Visitor statistics (20261224_001_site_visits.sql) ============
-- Visitor statistics: daily totals only. No cookies, no IP addresses, nothing about a person.
create table if not exists public.site_visits (
  day      date not null,
  event    text not null check (event in ('visit','view','order')),
  path     text not null,
  source   text not null,
  campaign text not null default '',
  n        integer not null default 0,
  primary key (day, event, path, source, campaign)
);
alter table public.site_visits enable row level security;
revoke all on public.site_visits from anon, authenticated;
grant select on public.site_visits to authenticated;
drop policy if exists site_visits_select on public.site_visits;
create policy site_visits_select on public.site_visits for select to authenticated
  using ((select private.has_perm('reports')));

-- The website calls this. It can only add 1 to a total.
create or replace function public.log_visit(p_event text, p_path text, p_source text, p_campaign text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Asia/Tbilisi')::date;
  c text := coalesce(p_campaign, '');
begin
  if p_event is null or p_event not in ('visit','view','order')
     or p_path   is null or p_path   !~ '^[a-z0-9/_-]{1,60}$'
     or p_source is null or p_source !~ '^[a-z0-9._-]{1,40}$'
     or c !~ '^[a-z0-9._-]{0,40}$' then
    return;
  end if;
  update public.site_visits set n = n + 1
   where day = d and event = p_event and path = p_path and source = p_source and campaign = c;
  if found then return; end if;
  -- made-up pages or names can't fill the table: after 1000 different rows in a day the rest share one row
  if (select count(*) from public.site_visits where day = d) >= 1000 then
    p_path := 'other'; p_source := 'other'; c := '';
  end if;
  insert into public.site_visits (day, event, path, source, campaign, n)
  values (d, p_event, p_path, p_source, c, 1)
  on conflict (day, event, path, source, campaign) do update set n = public.site_visits.n + 1;
end $$;
revoke all on function public.log_visit(text, text, text, text) from public;
grant execute on function public.log_visit(text, text, text, text) to anon, authenticated;

-- The admin panel's "Visitors" page. Runs with the admin's own rights, so the policy above applies.
create or replace function public.visit_report(p_from date, p_to date)
returns json language sql stable security invoker set search_path = '' as $$
  with v as (select * from public.site_visits where day between p_from and p_to)
  select json_build_object(
    'visits', coalesce((select sum(n) from v where event = 'visit'), 0),
    'views',  coalesce((select sum(n) from v where event = 'view'), 0),
    'orders', coalesce((select sum(n) from v where event = 'order'), 0),
    'by_day', coalesce((select json_agg(x) from (select day, sum(n) as visits from v where event = 'visit' group by day order by day) x), '[]'::json),
    'by_source', coalesce((select json_agg(x) from (
        select source, campaign, coalesce(sum(n) filter (where event = 'visit'), 0) as visits, coalesce(sum(n) filter (where event = 'order'), 0) as orders
        from v where event in ('visit','order') group by source, campaign order by 3 desc, 4 desc limit 50) x), '[]'::json),
    'by_page', coalesce((select json_agg(x) from (
        select path, sum(n) as views from v where event = 'view' group by path order by 2 desc limit 30) x), '[]'::json)
  );
$$;
revoke all on function public.visit_report(date, date) from public, anon;
grant execute on function public.visit_report(date, date) to authenticated;
