-- 살림당번 3단계: 그룹, 사람, 초대 코드
-- 표에는 아무도 직접 못 들어가고(RLS + 권한 회수), 아래 함수로만 읽고 쓴다.
-- 사람 확인: 그룹을 만든 사람은 로그인(auth.uid), 초대받은 사람은 기기 열쇠(p_key)의 해시.
create table public.salim_groups (
  id uuid primary key, owner uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('fam','work','friend','meet')), name text not null check (char_length(name) between 1 and 10),
  shop boolean not null default true, task boolean not null default true, check (shop or task),
  doc jsonb not null default '{}', ver integer not null default 1, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index salim_groups_owner on public.salim_groups(owner);
create table public.salim_members (
  group_id uuid not null references public.salim_groups(id) on delete cascade, id text not null check (char_length(id) between 1 and 40),
  name text not null check (char_length(name) between 1 and 10), color smallint not null check (color between 0 and 5), is_owner boolean not null default false,
  joined boolean not null default false, key_hash bytea, user_id uuid references auth.users(id) on delete set null,
  code text unique, code_exp timestamptz, seq bigint generated always as identity, primary key (group_id, id), unique (group_id, name));
create index salim_members_key on public.salim_members(key_hash) where key_hash is not null;
create index salim_members_user on public.salim_members(user_id) where user_id is not null;
create table public.salim_tries (ip text not null, at timestamptz not null default now());
create index salim_tries_at on public.salim_tries(at);
alter table public.salim_groups enable row level security;
alter table public.salim_members enable row level security;
alter table public.salim_tries enable row level security;
revoke all on public.salim_groups, public.salim_members, public.salim_tries from anon, authenticated;

create function public.salim_hash(k text) returns bytea language sql immutable set search_path = '' as
$$ select case when char_length(k) = 64 then pg_catalog.sha256(pg_catalog.convert_to(k, 'UTF8')) end $$;
/* 이 요청을 보낸 사람이 그룹에서 누구인지. 아니면 null */
create function public.salim_me(p_key text, g uuid) returns text language sql stable security definer set search_path = '' as
$$ select m.id from public.salim_members m where m.group_id = g and m.joined and (m.user_id = (select auth.uid()) or m.key_hash = public.salim_hash(p_key)) order by m.is_owner desc, m.seq limit 1 $$;
create function public.salim_is_owner(p_key text, g uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce((select m.is_owner from public.salim_members m where m.group_id = g and m.id = public.salim_me(p_key, g)), false) $$;
create function public.salim_new_code() returns text language plpgsql volatile set search_path = '' as $$
declare a constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; c text; i int;
begin
  loop
    b := uuid_send(gen_random_uuid()); c := '';
    for i in 0..5 loop c := c || substr(a, 1 + get_byte(b, i) % 31, 1); end loop;
    exit when not exists (select 1 from public.salim_members where code = c);
  end loop;
  return c;
end $$;

/* 내 그룹 모두. p_have의 버전과 같으면 doc은 보내지 않는다(몇 초마다 부르므로 가볍게) */
create function public.salim_pull(p_key text, p_have jsonb default '{}') returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('user', auth.uid() is not null, 'groups', coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id, 'kind', g.kind, 'name', g.name, 'shop', g.shop, 'task', g.task, 'ver', g.ver, 'me', x.me, 'mine', o.is_owner, 'at', g.created_at,
    'doc', case when (p_have ->> g.id::text) is distinct from g.ver::text then g.doc end,
    'members', (select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'color', m.color, 'on', m.joined, 'owner', m.is_owner, 'code', case when m.code_exp > now() then m.code end) order by m.seq) from public.salim_members m where m.group_id = g.id)
  ) order by g.created_at), '[]'))
  from (select distinct m.group_id from public.salim_members m where m.joined and (m.user_id = (select auth.uid()) or m.key_hash = public.salim_hash(p_key))) i
  join public.salim_groups g on g.id = i.group_id
  cross join lateral (select public.salim_me(p_key, g.id) as me) x
  join public.salim_members o on o.group_id = g.id and o.id = x.me $$;

create function public.salim_create(p_id uuid, p_kind text, p_name text, p_shop boolean, p_task boolean, p_doc jsonb, p_members jsonb, p_me text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n int := jsonb_array_length(p_members);
begin
  if u is null then return '{"err":"login"}'; end if;
  if exists (select 1 from public.salim_groups where id = p_id and owner = u) then return '{"ok":true}'; end if; -- 응답이 끊겨 다시 보낸 경우
  perform pg_advisory_xact_lock(hashtextextended(u::text, 0));
  if (select count(*) from public.salim_groups where owner = u) >= 10 then return '{"err":"many"}'; end if;
  if n < 1 or n > 12 or not (p_shop or p_task) or char_length(p_doc::text) > 400000 or not exists (select 1 from jsonb_array_elements(p_members) e where e ->> 'id' = p_me) then return '{"err":"bad"}'; end if;
  insert into public.salim_groups(id, owner, kind, name, shop, task, doc) values (p_id, u, p_kind, btrim(p_name), p_shop, p_task, p_doc);
  insert into public.salim_members(group_id, id, name, color, is_owner, joined, user_id)
    select p_id, e ->> 'id', btrim(e ->> 'name'), (e ->> 'color')::int, e ->> 'id' = p_me, e ->> 'id' = p_me, case when e ->> 'id' = p_me then u end from jsonb_array_elements(p_members) with ordinality t(e, i) order by i;
  return '{"ok":true}';
exception when unique_violation or check_violation or not_null_violation or invalid_text_representation then return '{"err":"bad"}';
end $$;

/* 누가 먼저 바꿨으면 저장하지 않고 최신 내용을 돌려준다. 앱이 합쳐서 다시 보낸다 */
create function public.salim_save(p_key text, g uuid, p_base integer, p_doc jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if public.salim_me(p_key, g) is null then return '{"err":"out"}'; end if;
  if jsonb_typeof(p_doc) <> 'object' or char_length(p_doc::text) > 400000 then return '{"err":"big"}'; end if;
  select ver, doc into r from public.salim_groups where id = g for update;
  if r.ver <> p_base then return jsonb_build_object('ver', r.ver, 'doc', r.doc); end if;
  update public.salim_groups set doc = p_doc, ver = ver + 1, updated_at = now() where id = g;
  return jsonb_build_object('ok', true, 'ver', p_base + 1);
end $$;

/* 사람 추가. p_code가 거짓이면 이름표만 만든다 */
create function public.salim_invite(p_key text, g uuid, p_id text, p_name text, p_code boolean default true) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c text; col int;
begin
  if public.salim_me(p_key, g) is null then return '{"err":"out"}'; end if;
  perform 1 from public.salim_groups where id = g for update;
  if (select count(*) from public.salim_members where group_id = g) >= 12 then return '{"err":"full"}'; end if;
  if exists (select 1 from public.salim_members where group_id = g and name = btrim(p_name)) then return '{"err":"name"}'; end if;
  select s into col from generate_series(0, 5) s order by (select count(*) from public.salim_members m where m.group_id = g and m.color = s), s limit 1;
  if p_code then c := public.salim_new_code(); end if;
  insert into public.salim_members(group_id, id, name, color, code, code_exp) values (g, p_id, btrim(p_name), col, c, case when p_code then now() + interval '7 days' end);
  return jsonb_build_object('ok', true, 'code', c);
exception when unique_violation or check_violation or not_null_violation then return '{"err":"bad"}';
end $$;

/* 초대 코드 받기. 이미 들어온 사람의 새 코드(폰을 바꿨을 때)는 만든 사람만 */
create function public.salim_code(p_key text, g uuid, p_id text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m record; c text;
begin
  if public.salim_me(p_key, g) is null then return '{"err":"out"}'; end if;
  select * into m from public.salim_members where group_id = g and id = p_id for update;
  if m.id is null or m.is_owner then return '{"err":"gone"}'; end if;
  if m.joined and not public.salim_is_owner(p_key, g) then return '{"err":"owner"}'; end if;
  if m.code is not null and m.code_exp > now() + interval '1 day' then return jsonb_build_object('ok', true, 'code', m.code); end if;
  c := public.salim_new_code();
  update public.salim_members set code = c, code_exp = now() + interval '7 days' where group_id = g and id = p_id;
  return jsonb_build_object('ok', true, 'code', c);
end $$;

/* 코드를 마구 넣어 보는 것을 막는다: 한 곳에서 10분에 10번, 전체 300번까지만 틀릴 수 있다 */
create function public.salim_ip() returns text language sql stable set search_path = '' as $$
  select coalesce(nullif(h ->> 'cf-connecting-ip', ''), nullif(split_part(h ->> 'x-forwarded-for', ',', 1), ''), '?') from (select coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb h) x $$;
create function public.salim_blocked() returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) >= 300 or count(*) filter (where ip = public.salim_ip()) >= 10 from public.salim_tries where at > now() - interval '10 minutes' $$;
create function public.salim_wrong() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  delete from public.salim_tries where at < now() - interval '1 hour';
  insert into public.salim_tries(ip) values (public.salim_ip());
  return '{"err":"code"}';
end $$;
create function public.salim_peek(p_key text, p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m record; r jsonb;
begin
  if public.salim_blocked() then return '{"err":"slow"}'; end if;
  select * into m from public.salim_members where code = upper(p_code) and code_exp > now();
  if m.id is null then return public.salim_wrong(); end if;
  select jsonb_build_object('id', g.id, 'kind', g.kind, 'name', g.name, 'who', m.name, 'in', public.salim_me(p_key, g.id) is not null,
    'from', (select o.name from public.salim_members o where o.group_id = g.id and o.is_owner),
    'members', (select jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'color', o.color) order by o.seq) from public.salim_members o where o.group_id = g.id and o.joined)) into r
  from public.salim_groups g where g.id = m.group_id;
  return r;
end $$;
create function public.salim_join(p_key text, p_code text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m record;
begin
  if public.salim_hash(p_key) is null then return '{"err":"bad"}'; end if;
  if public.salim_blocked() then return '{"err":"slow"}'; end if;
  select * into m from public.salim_members where code = upper(p_code) and code_exp > now() for update;
  if m.id is null then return public.salim_wrong(); end if;
  if public.salim_me(p_key, m.group_id) is not null then return '{"err":"in"}'; end if;
  if exists (select 1 from public.salim_members where group_id = m.group_id and name = btrim(p_name) and id <> m.id) then return '{"err":"name"}'; end if;
  update public.salim_members set joined = true, name = btrim(p_name), key_hash = public.salim_hash(p_key), user_id = auth.uid(), code = null, code_exp = null where group_id = m.group_id and id = m.id;
  return jsonb_build_object('ok', true, 'id', m.group_id);
exception when unique_violation or check_violation or not_null_violation then return '{"err":"bad"}';
end $$;

create function public.salim_rename(p_key text, g uuid, p_id text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if public.salim_me(p_key, g) is null then return '{"err":"out"}'; end if;
  update public.salim_members set name = btrim(p_name) where group_id = g and id = p_id;
  return case when found then '{"ok":true}' else '{"err":"gone"}' end::jsonb;
exception when unique_violation then return '{"err":"name"}'; when check_violation or not_null_violation then return '{"err":"bad"}';
end $$;
/* 내보내기, 초대 삭제, 스스로 나가기. 그룹 모두가 할 수 있고 만든 사람은 내보낼 수 없다 */
create function public.salim_remove(p_key text, g uuid, p_id text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if public.salim_me(p_key, g) is null then return '{"err":"out"}'; end if;
  if exists (select 1 from public.salim_members where group_id = g and id = p_id and is_owner) then return '{"err":"owner"}'; end if;
  delete from public.salim_members where group_id = g and id = p_id;
  return '{"ok":true}';
end $$;
create function public.salim_update(p_key text, g uuid, p_name text, p_shop boolean, p_task boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.salim_is_owner(p_key, g) then return '{"err":"owner"}'; end if;
  update public.salim_groups set name = btrim(p_name), shop = p_shop, task = p_task where id = g;
  return '{"ok":true}';
exception when check_violation or not_null_violation then return '{"err":"bad"}';
end $$;
create function public.salim_drop(p_key text, g uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.salim_is_owner(p_key, g) then return '{"err":"owner"}'; end if;
  delete from public.salim_groups where id = g;
  return '{"ok":true}';
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as s, p.proname as n from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'salim\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.n in ('salim_pull','salim_create','salim_save','salim_invite','salim_code','salim_peek','salim_join','salim_rename','salim_remove','salim_update','salim_drop') then
      execute format('grant execute on function %s to anon, authenticated', f.s);
    end if;
  end loop;
end $$;
