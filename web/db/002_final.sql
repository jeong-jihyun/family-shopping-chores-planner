-- 살림당번 마무리: 바꾸기 부탁 알림, 장보기 부탁 링크, 폰 알림
-- 여러 번 붙여 넣어도 괜찮다. salim_ 으로 시작하는 것만 만들고 고친다. 001을 먼저 넣어야 한다.
create table if not exists public.salim_links (
  group_id uuid primary key references public.salim_groups(id) on delete cascade, token text not null unique, by_id text not null, exp timestamptz not null);
create table if not exists public.salim_subs (
  endpoint text primary key check (char_length(endpoint) <= 1000), p256dh text not null check (char_length(p256dh) <= 200), auth text not null check (char_length(auth) <= 100),
  key_hash bytea not null, user_id uuid references auth.users(id) on delete cascade, prefs jsonb not null default '{}', at timestamptz not null default now());
create index if not exists salim_subs_key on public.salim_subs(key_hash);
create index if not exists salim_subs_user on public.salim_subs(user_id) where user_id is not null;
-- 보낼 알림. 보내면서 지운다
create table if not exists public.salim_outbox (
  id bigint generated always as identity primary key, endpoint text not null references public.salim_subs(endpoint) on delete cascade, group_id uuid references public.salim_groups(id) on delete cascade,
  kind text not null check (kind in ('ask','answer','shop','test')), ref text, ids text[], due timestamptz not null default now());
create unique index if not exists salim_outbox_shop on public.salim_outbox(endpoint, group_id) where kind = 'shop';
create unique index if not exists salim_outbox_test on public.salim_outbox(endpoint) where kind = 'test';
create index if not exists salim_outbox_due on public.salim_outbox(due);
-- 같은 할 일 알림을 두 번 보내지 않게
create table if not exists public.salim_sent (endpoint text not null references public.salim_subs(endpoint) on delete cascade, k text not null, at timestamptz not null default now(), primary key (endpoint, k));
-- 보내는 서버만 아는 열쇠의 해시. 열쇠 자체는 여기에 없다
create table if not exists public.salim_sender (one boolean primary key default true check (one), hash bytea not null, tick timestamptz not null default 'epoch');
insert into public.salim_sender(hash) values ('\x456fbb31f174ab5064f6276f86315ca78de4d8fe30da54d05b6969d9a2d2a926') on conflict (one) do update set hash = excluded.hash;
alter table public.salim_links enable row level security;
alter table public.salim_subs enable row level security;
alter table public.salim_outbox enable row level security;
alter table public.salim_sent enable row level security;
alter table public.salim_sender enable row level security;
revoke all on public.salim_links, public.salim_subs, public.salim_outbox, public.salim_sent, public.salim_sender from anon, authenticated;

/* 조용한 시간이면 끝나는 때로 미룬다 (한국 시각) */
create or replace function public.salim_quiet(p jsonb, t timestamptz) returns timestamptz language plpgsql stable set search_path = '' as $$
declare l timestamp := t at time zone 'Asia/Seoul'; h int := extract(hour from l); a int := coalesce((p ->> 'q1')::int, 22); b int := coalesce((p ->> 'q2')::int, 7);
begin
  if not coalesce((p ->> 'quiet')::boolean, true) or a = b then return t; end if;
  if (a < b and h >= a and h < b) or (a > b and (h >= a or h < b)) then
    return (date_trunc('day', l) + make_interval(days => case when a > b and h >= a then 1 else 0 end, hours => b)) at time zone 'Asia/Seoul';
  end if;
  return t;
end $$;
/* 이 그룹 사람들의 폰 */
create or replace function public.salim_phones(g uuid) returns table (endpoint text, me text, prefs jsonb) language sql stable security definer set search_path = '' as $$
  select distinct on (s.endpoint) s.endpoint, m.id, s.prefs from public.salim_subs s join public.salim_members m on m.group_id = g and m.joined and (m.key_hash = s.key_hash or m.user_id = s.user_id) order by s.endpoint, m.is_owner desc, m.seq $$;
/* 보내는 서버를 깨운다. 실패해도 저장은 그대로 된다 */
create or replace function public.salim_ping(p_tasks boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(url := 'https://salim-dangbun.vercel.app/api/push', body := jsonb_build_object('tasks', p_tasks), headers := '{"content-type":"application/json"}'::jsonb, timeout_milliseconds := 8000);
exception when others then null;
end $$;
/* 저장할 때 무엇이 새로 생겼는지 보고 보낼 알림을 적어 둔다 */
create or replace function public.salim_note(g uuid, p_old jsonb, p_new jsonb, p_me text) returns void language plpgsql security definer set search_path = '' as $$
declare a jsonb; o jsonb; ids text[]; n int := 0; c int; r record;
begin
  if not exists (select 1 from public.salim_phones(g)) then return; end if;
  select shop, task into r from public.salim_groups where id = g;
  if r.task and jsonb_typeof(p_new -> 'asks') = 'array' and p_new -> 'asks' is distinct from p_old -> 'asks' then
    for a in select * from jsonb_array_elements(p_new -> 'asks') loop
      select e into o from jsonb_array_elements(case when jsonb_typeof(p_old -> 'asks') = 'array' then p_old -> 'asks' else '[]' end) e where e ->> 'id' = a ->> 'id' limit 1;
      if o is null and a ->> 'st' = 'wait' then
        insert into public.salim_outbox(endpoint, group_id, kind, ref, due) select p.endpoint, g, 'ask', a ->> 'id', public.salim_quiet(p.prefs, now()) from public.salim_phones(g) p where p.me = a ->> 'to' and p.me <> p_me and coalesce((p.prefs ->> 'req')::boolean, true);
      elsif o ->> 'st' = 'wait' and a ->> 'st' in ('ok', 'no') then
        insert into public.salim_outbox(endpoint, group_id, kind, ref, due) select p.endpoint, g, 'answer', a ->> 'id', public.salim_quiet(p.prefs, now()) from public.salim_phones(g) p where p.me = a ->> 'from' and p.me <> p_me and coalesce((p.prefs ->> 'req')::boolean, true);
      else continue; end if;
      get diagnostics c = row_count; n := n + c;
    end loop;
  end if;
  if r.shop and jsonb_typeof(p_new -> 'items') = 'array' and p_new -> 'items' is distinct from p_old -> 'items' then
    select array_agg(e ->> 'id') into ids from jsonb_array_elements(p_new -> 'items') e where not coalesce((e ->> 'done')::boolean, false)
      and not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p_old -> 'items') = 'array' then p_old -> 'items' else '[]' end) q where q ->> 'id' = e ->> 'id');
    -- 10분 동안 모아 한 번만 보낸다
    if ids is not null then
      insert into public.salim_outbox(endpoint, group_id, kind, ids, due) select p.endpoint, g, 'shop', ids, public.salim_quiet(p.prefs, now() + interval '10 minutes') from public.salim_phones(g) p where p.me <> p_me and coalesce((p.prefs ->> 'shop')::boolean, true)
        on conflict (endpoint, group_id) where kind = 'shop' do update set ids = (public.salim_outbox.ids || excluded.ids)[1:200];
    end if;
  end if;
  if n > 0 then perform public.salim_ping(false); end if;
exception when others then raise warning 'salim_note: %', sqlerrm;
end $$;
create or replace function public.salim_save(p_key text, g uuid, p_base integer, p_doc jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r record; me text := public.salim_me(p_key, g);
begin
  if me is null then return '{"err":"out"}'; end if;
  if jsonb_typeof(p_doc) <> 'object' or char_length(p_doc::text) > 400000 then return '{"err":"big"}'; end if;
  select ver, doc into r from public.salim_groups where id = g for update;
  if r.ver <> p_base then return jsonb_build_object('ver', r.ver, 'doc', r.doc); end if;
  update public.salim_groups set doc = p_doc, ver = ver + 1, updated_at = now() where id = g;
  perform public.salim_note(g, r.doc, p_doc, me);
  return jsonb_build_object('ok', true, 'ver', p_base + 1);
end $$;

/* 001과 같고, 열려 있는 장보기 부탁 링크를 함께 준다 */
create or replace function public.salim_pull(p_key text, p_have jsonb default '{}') returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('user', auth.uid() is not null, 'groups', coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id, 'kind', g.kind, 'name', g.name, 'shop', g.shop, 'task', g.task, 'ver', g.ver, 'me', x.me, 'mine', o.is_owner, 'at', g.created_at,
    'doc', case when (p_have ->> g.id::text) is distinct from g.ver::text then g.doc end,
    'link', (select jsonb_build_object('t', l.token, 'exp', l.exp) from public.salim_links l where l.group_id = g.id and l.exp > now()),
    'members', (select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'color', m.color, 'on', m.joined, 'owner', m.is_owner, 'code', case when m.code_exp > now() then m.code end) order by m.seq) from public.salim_members m where m.group_id = g.id)
  ) order by g.created_at), '[]'))
  from (select distinct m.group_id from public.salim_members m where m.joined and (m.user_id = (select auth.uid()) or m.key_hash = public.salim_hash(p_key))) i
  join public.salim_groups g on g.id = i.group_id
  cross join lateral (select public.salim_me(p_key, g.id) as me) x
  join public.salim_members o on o.group_id = g.id and o.id = x.me $$;
/* 001과 같고, 들어와 있는 사람이 자기 폰을 옮길 때 쓰는 코드는 스스로 받을 수 있다 (아이폰 홈 화면 앱) */
create or replace function public.salim_code(p_key text, g uuid, p_id text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m record; c text; me text := public.salim_me(p_key, g);
begin
  if me is null then return '{"err":"out"}'; end if;
  select * into m from public.salim_members where group_id = g and id = p_id for update;
  if m.id is null or m.is_owner then return '{"err":"gone"}'; end if;
  if m.joined and m.id <> me and not public.salim_is_owner(p_key, g) then return '{"err":"owner"}'; end if;
  if m.code is not null and m.code_exp > now() + interval '1 day' then return jsonb_build_object('ok', true, 'code', m.code); end if;
  c := public.salim_new_code();
  update public.salim_members set code = c, code_exp = now() + interval '7 days' where group_id = g and id = p_id;
  return jsonb_build_object('ok', true, 'code', c);
end $$;

/* 장보기 부탁 링크: 24시간, 그룹에 하나. 링크를 아는 사람은 목록을 보고 체크만 할 수 있다 */
create or replace function public.salim_link_open(p_key text, g uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := public.salim_me(p_key, g); l record;
begin
  if me is null or not (select shop from public.salim_groups where id = g) then return '{"err":"out"}'; end if;
  delete from public.salim_links where group_id = g and exp <= now();
  insert into public.salim_links(group_id, token, by_id, exp) values (g, replace(gen_random_uuid()::text, '-', ''), me, now() + interval '24 hours') on conflict (group_id) do nothing;
  select * into l from public.salim_links where group_id = g;
  return jsonb_build_object('ok', true, 't', l.token, 'exp', l.exp);
end $$;
create or replace function public.salim_link_close(p_key text, g uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if public.salim_me(p_key, g) is null then return '{"err":"out"}'; end if;
  delete from public.salim_links where group_id = g; return '{"ok":true}';
end $$;
create or replace function public.salim_buy(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('ok', true, 'from', coalesce(m.name, ''), 'kind', g.kind, 'exp', l.exp, 'items', coalesce((select jsonb_agg(jsonb_build_object('id', e ->> 'id', 'name', e ->> 'name', 'qty', e -> 'qty', 'memo', e ->> 'memo', 'corner', e -> 'corner', 'done', coalesce((e ->> 'done')::boolean, false)) order by i)
      from jsonb_array_elements(case when jsonb_typeof(g.doc -> 'items') = 'array' then g.doc -> 'items' else '[]' end) with ordinality t(e, i) where not coalesce((e ->> 'done')::boolean, false) or coalesce(e ->> 'doneAt', '9') >= to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD')), '[]'))
    from public.salim_links l join public.salim_groups g on g.id = l.group_id and g.shop left join public.salim_members m on m.group_id = g.id and m.id = l.by_id where l.token = p_token and l.exp > now()), '{"err":"closed"}') $$;
create or replace function public.salim_buy_check(p_token text, p_item text, p_on boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  select l.group_id into g from public.salim_links l join public.salim_groups x on x.id = l.group_id and x.shop where l.token = p_token and l.exp > now();
  if g is null then return '{"err":"closed"}'; end if;
  perform 1 from public.salim_groups where id = g for update;
  update public.salim_groups set ver = ver + 1, updated_at = now(), doc = jsonb_set(doc, '{items}', (select jsonb_agg(case when e ->> 'id' = p_item
      then (e - 'guest') || jsonb_build_object('done', p_on, 'doneAt', case when p_on then to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD') end) || case when p_on then '{"guest":true}'::jsonb else '{}'::jsonb end else e end order by i) from jsonb_array_elements(doc -> 'items') with ordinality t(e, i)))
    where id = g and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(doc -> 'items') = 'array' then doc -> 'items' else '[]' end) e where e ->> 'id' = p_item and coalesce((e ->> 'done')::boolean, false) <> p_on);
  return public.salim_buy(p_token);
end $$;

/* 이 폰에서 알림 받기. 주소는 브라우저 회사의 알림 서버만 받는다 */
create or replace function public.salim_sub(p_key text, p_sub jsonb, p_prefs jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h bytea := public.salim_hash(p_key); u uuid := auth.uid();
begin
  if h is null or char_length(p_prefs::text) > 500 or coalesce(p_sub ->> 'endpoint', '') !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then return '{"err":"bad"}'; end if;
  if not exists (select 1 from public.salim_members where joined and (key_hash = h or user_id = u)) then return '{"err":"nogroup"}'; end if;
  insert into public.salim_subs(endpoint, p256dh, auth, key_hash, user_id, prefs) values (p_sub ->> 'endpoint', p_sub #>> '{keys,p256dh}', p_sub #>> '{keys,auth}', h, u, p_prefs)
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, key_hash = excluded.key_hash, user_id = excluded.user_id, prefs = excluded.prefs, at = now();
  delete from public.salim_subs where endpoint in (select endpoint from public.salim_subs where key_hash = h or user_id = u order by at desc offset 10);
  return '{"ok":true}';
exception when not_null_violation or check_violation then return '{"err":"bad"}';
end $$;
create or replace function public.salim_unsub(p_key text, p_endpoint text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin delete from public.salim_subs where endpoint = p_endpoint and key_hash = public.salim_hash(p_key); return '{"ok":true}'; end $$;
create or replace function public.salim_test(p_key text, p_endpoint text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.salim_subs where endpoint = p_endpoint and key_hash = public.salim_hash(p_key)) then return '{"err":"nosub"}'; end if;
  insert into public.salim_outbox(endpoint, kind) values (p_endpoint, 'test') on conflict (endpoint) where kind = 'test' do nothing;
  perform public.salim_ping(false); return '{"ok":true}';
end $$;

/* 아래 셋은 보내는 서버만 부른다 */
create or replace function public.salim_is_sender(p_secret text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.salim_sender where hash = pg_catalog.sha256(pg_catalog.convert_to(p_secret, 'UTF8'))) $$;
create or replace function public.salim_push_take(p_secret text, p_tasks boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare msgs jsonb; gs jsonb := '[]';
begin
  if not public.salim_is_sender(p_secret) then return '{"err":"no"}'; end if;
  with d as (delete from public.salim_outbox where id in (select id from public.salim_outbox where due <= now() order by due limit 200 for update skip locked) returning *)
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', d.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'kind', d.kind, 'g', d.group_id, 'group', g.name, 'gk', g.kind, 'ask', a.v, 'who', w.name, 'names', i.names)), '[]') into msgs
  from d join public.salim_subs s on s.endpoint = d.endpoint left join public.salim_groups g on g.id = d.group_id
  left join lateral (select e as v from jsonb_array_elements(case when jsonb_typeof(g.doc -> 'asks') = 'array' then g.doc -> 'asks' else '[]' end) e where e ->> 'id' = d.ref and (e ->> 'st' = 'wait') = (d.kind = 'ask') limit 1) a on d.kind in ('ask', 'answer')
  left join public.salim_members w on w.group_id = g.id and w.id = a.v ->> case when d.kind = 'ask' then 'from' else 'to' end
  left join lateral (select jsonb_agg(e ->> 'name') as names from jsonb_array_elements(case when jsonb_typeof(g.doc -> 'items') = 'array' then g.doc -> 'items' else '[]' end) e where e ->> 'id' = any(d.ids) and not coalesce((e ->> 'done')::boolean, false)) i on d.kind = 'shop'
  -- 그사이 취소하거나 이미 산 것은 보내지 않는다
  where d.kind = 'test' or (d.kind = 'shop' and i.names is not null) or a.v is not null;
  if p_tasks then
    update public.salim_sender set tick = now() where tick < now() - interval '1 minute';
    if found then
      select coalesce(jsonb_agg(x), '[]') into gs from (select jsonb_build_object('id', g.id, 'name', g.name, 'doc', g.doc - array['items', 'favs', 'bought', 'shares', 'asks'], 'members', (select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'color', m.color)) from public.salim_members m where m.group_id = g.id),
          'subs', jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'me', p.me, 'prefs', p.prefs))) x
        from public.salim_groups g cross join lateral public.salim_phones(g.id) p join public.salim_subs s on s.endpoint = p.endpoint where g.task and coalesce((p.prefs ->> 'task')::boolean, true) group by g.id) y;
    end if;
  end if;
  return jsonb_build_object('msgs', msgs, 'groups', gs);
end $$;
create or replace function public.salim_push_claim(p_secret text, p_rows jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  if not public.salim_is_sender(p_secret) then return '{"err":"no"}'; end if;
  with n as (insert into public.salim_sent(endpoint, k) select e ->> 'e', e ->> 'k' from jsonb_array_elements(p_rows) e where exists (select 1 from public.salim_subs s where s.endpoint = e ->> 'e') on conflict do nothing returning endpoint, k)
  select coalesce(jsonb_agg(jsonb_build_object('e', endpoint, 'k', k)), '[]') into r from n;
  return jsonb_build_object('rows', r);
end $$;
create or replace function public.salim_push_gone(p_secret text, p_ends jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.salim_is_sender(p_secret) then return '{"err":"no"}'; end if;
  delete from public.salim_subs where endpoint in (select jsonb_array_elements_text(p_ends)); return '{"ok":true}';
end $$;

/* 5분마다: 보낼 것이 있을 때만 서버를 깨우고, 지난 것을 치운다 */
create or replace function public.salim_tick() returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.salim_sent where at < now() - interval '3 days'; delete from public.salim_links where exp < now();
  if exists (select 1 from public.salim_outbox where due <= now()) or exists (select 1 from public.salim_subs where coalesce((prefs ->> 'task')::boolean, true)) then perform public.salim_ping(true); end if;
  begin delete from cron.job_run_details d using cron.job j where j.jobid = d.jobid and j.jobname = 'salim-tick' and d.end_time < now() - interval '2 days'; exception when others then null; end;
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as s, p.proname as n from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'salim\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.n in ('salim_pull','salim_create','salim_save','salim_invite','salim_code','salim_peek','salim_join','salim_rename','salim_remove','salim_update','salim_drop',
      'salim_link_open','salim_link_close','salim_buy','salim_buy_check','salim_sub','salim_unsub','salim_test','salim_push_take','salim_push_claim','salim_push_gone') then
      execute format('grant execute on function %s to anon, authenticated', f.s);
    end if;
  end loop;
end $$;

/* 정해진 시각에 돌리는 기능 켜기. 무료 요금제에 들어 있다 */
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') and exists (select 1 from pg_available_extensions where name = 'pg_net') then
    execute 'create extension if not exists pg_net'; execute 'create extension if not exists pg_cron';
    execute $q$select cron.schedule('salim-tick', '*/5 * * * *', 'select public.salim_tick()')$q$;
  end if;
end $$;
select case when exists (select 1 from pg_extension where extname = 'pg_cron') then '모두 끝났어요' else '알림 시계(pg_cron)가 켜지지 않았어요' end as "결과";
