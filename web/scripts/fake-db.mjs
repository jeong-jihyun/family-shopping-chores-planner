// 시험용 저장소. 메모리 Postgres에 db/*.sql을 넣고 Supabase처럼 함수를 부른다. 실제 저장소에는 연결하지 않는다
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
export async function open() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;`);
  for (const f of ['001_groups', '002_final', '002_final']) await db.exec(readFileSync(new URL(`../db/${f}.sql`, import.meta.url), 'utf8')); // 002는 두 번 넣어도 되는지 함께 본다
  const rpc = (fn, args, { user = '', headers = {} } = {}) => db.transaction(async tx => {
    if (user) await tx.query('insert into auth.users values ($1) on conflict do nothing', [user]);
    await tx.query("select set_config('request.uid', $1, true), set_config('request.headers', $2, true)", [user, JSON.stringify(headers)]);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    const keys = Object.keys(args); if (!/^salim_\w+$/.test(fn) || keys.some(k => !/^\w+$/.test(k))) throw Error('bad call');
    const vals = keys.map(k => typeof args[k] === 'object' && args[k] !== null ? JSON.stringify(args[k]) : args[k]);
    return (await tx.query(`select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`, vals)).rows[0].r;
  });
  return { db, rpc };
}
