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
