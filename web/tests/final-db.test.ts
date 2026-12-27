// 마무리 저장소 규칙 시험: 장보기 부탁 링크, 알림 받을 폰, 보낼 알림
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { open } from '../scripts/fake-db.mjs';
const A = 'a'.repeat(64), B = 'b'.repeat(64), C = 'c'.repeat(64), U = '00000000-0000-4000-8000-00000000000a', G = '11111111-1111-4111-8111-111111111111', o = { user: U }, S = 'test-secret';
const item = (id: string, name: string, done = false) => ({ id, name, qty: 1, memo: '', corner: 0, done, doneAt: done ? '2000-01-01' : null }), sub = (n: string) => ({ endpoint: `https://fcm.googleapis.com/${n}`, keys: { p256dh: 'p', auth: 'x' } });
async function start() {
  const x = await open(), { rpc, db } = x; await db.query('update salim_sender set hash = $1', [createHash('sha256').update(S).digest()]);
  await rpc('salim_create', { p_id: G, p_kind: 'fam', p_name: '우리집', p_shop: true, p_task: true, p_doc: { items: [item('1', '우유'), item('2', '김', true)] }, p_members: [{ id: 'm1', name: '아빠', color: 0 }, { id: 'm2', name: '엄마', color: 1 }], p_me: 'm1' }, o);
  const { code } = await rpc('salim_code', { p_key: A, g: G, p_id: 'm2' }, o); await rpc('salim_join', { p_key: B, p_code: code, p_name: '엄마' }); return x;
}
const quiet = { quiet: false }, now = async (db: { exec: (s: string) => Promise<unknown> }) => db.exec("update salim_outbox set due = now() - interval '1 second'; update salim_sender set tick = 'epoch'");
test('부탁 링크: 체크만, 24시간, 닫기', async () => {
  const { rpc, db } = await start(); assert.equal((await rpc('salim_link_open', { p_key: C, g: G })).err, 'out');
  const l = await rpc('salim_link_open', { p_key: B, g: G }); assert.match(l.t, /^[0-9a-f]{32}$/); assert.equal((await rpc('salim_link_open', { p_key: A, g: G }, o)).t, l.t, '그룹에 하나'); assert.equal((await rpc('salim_pull', { p_key: A }, o)).groups[0].link.t, l.t);
  let b = await rpc('salim_buy', { p_token: l.t }); assert.deepEqual([b.from, b.items.map((x: { name: string }) => x.name)], ['엄마', ['우유']], '어제 담은 것은 안 보임'); assert.deepEqual(Object.keys(b).sort(), ['exp', 'from', 'items', 'kind', 'ok']);
  b = await rpc('salim_buy_check', { p_token: l.t, p_item: '1', p_on: true }); assert.equal(b.items[0].done, true); let g = (await rpc('salim_pull', { p_key: A }, o)).groups[0]; assert.deepEqual([g.ver, g.doc.items[0].done, g.doc.items[0].guest, g.doc.items.length], [2, true, true, 2]);
  await rpc('salim_buy_check', { p_token: l.t, p_item: '1', p_on: true }); await rpc('salim_buy_check', { p_token: l.t, p_item: 'zz', p_on: true }); assert.equal((await rpc('salim_pull', { p_key: A }, o)).groups[0].ver, 2, '바뀐 것이 없으면 그대로');
  await rpc('salim_buy_check', { p_token: l.t, p_item: '1', p_on: false }); g = (await rpc('salim_pull', { p_key: A }, o)).groups[0]; assert.deepEqual([g.doc.items[0].done, 'guest' in g.doc.items[0], g.doc.items[0].doneAt], [false, false, null]);
  await db.exec("update salim_links set exp = now() - interval '1 second'"); assert.equal((await rpc('salim_buy', { p_token: l.t })).err, 'closed'); assert.equal((await rpc('salim_buy_check', { p_token: l.t, p_item: '1', p_on: true })).err, 'closed'); const l2 = await rpc('salim_link_open', { p_key: A, g: G }, o); assert.notEqual(l2.t, l.t); await rpc('salim_link_close', { p_key: B, g: G }); assert.equal((await rpc('salim_buy', { p_token: l2.t })).err, 'closed');
});
test('폰 등록: 그룹 사람만, 알림 서버 주소만', async () => {
  const { rpc, db } = await start(); assert.equal((await rpc('salim_sub', { p_key: C, p_sub: sub('c'), p_prefs: {} })).err, 'nogroup'); for (const e of ['http://fcm.googleapis.com/x', 'https://evil.com/fcm.googleapis.com/', 'https://fcm.googleapis.com.evil.com/x']) assert.equal((await rpc('salim_sub', { p_key: B, p_sub: { ...sub('b'), endpoint: e }, p_prefs: {} })).err, 'bad');
  for (let i = 0; i < 12; i++) assert.ok((await rpc('salim_sub', { p_key: B, p_sub: sub(`b${i}`), p_prefs: {} })).ok); assert.equal((await db.query('select 1 from salim_subs')).rows.length, 10); await rpc('salim_unsub', { p_key: C, p_endpoint: 'https://fcm.googleapis.com/b11' }); assert.equal((await db.query('select 1 from salim_subs')).rows.length, 10, '남의 것은 못 지움');
  for (const role of ['anon', 'authenticated']) { await db.exec(`set role ${role}`); for (const q of ['select * from salim_subs', 'select * from salim_outbox', 'select * from salim_links', 'select * from salim_sender', 'select salim_tick()', 'select salim_ping(true)', "select salim_is_sender('x')"]) await assert.rejects(db.query(q), /permission denied/); await db.exec('reset role'); }
  assert.equal((await rpc('salim_push_take', { p_secret: 'wrong', p_tasks: true })).err, 'no'); assert.equal((await rpc('salim_push_gone', { p_secret: 'wrong', p_ends: ['https://fcm.googleapis.com/b11'] })).err, 'no');
});
test('부탁, 답, 새 물건 알림: 상대에게만, 물건은 모아서 한 번', async () => {
  const { rpc, db } = await start(); await rpc('salim_sub', { p_key: A, p_sub: sub('a'), p_prefs: quiet }, o); await rpc('salim_sub', { p_key: B, p_sub: sub('b'), p_prefs: quiet });
  const ask = { id: 'x', from: 'm1', to: 'm2', a: '2026-12-28|d', b: null, an: '설거지', bn: '', why: '', at: 1, st: 'wait' }, d0 = { items: [item('1', '우유')], asks: [ask] }, take = async (t = false) => rpc('salim_push_take', { p_secret: S, p_tasks: t });
  assert.ok((await rpc('salim_save', { p_key: A, g: G, p_base: 1, p_doc: d0 }, o)).ok); let r = await take(); assert.deepEqual(r.msgs.map((m: Record<string, string>) => [m.kind, m.endpoint.slice(-1), m.who]), [['ask', 'b', '아빠']]); assert.equal((await take()).msgs.length, 0, '한 번만');
  await rpc('salim_save', { p_key: B, g: G, p_base: 2, p_doc: { ...d0, asks: [{ ...ask, st: 'ok' }] } }); r = await take(); assert.deepEqual(r.msgs.map((m: Record<string, string>) => [m.kind, m.endpoint.slice(-1), m.who]), [['answer', 'a', '엄마']]);
  await rpc('salim_save', { p_key: A, g: G, p_base: 3, p_doc: { ...d0, items: [item('1', '우유'), item('3', '두부')] } }, o); await rpc('salim_save', { p_key: A, g: G, p_base: 4, p_doc: { ...d0, items: [item('1', '우유'), item('3', '두부'), item('4', '파')] } }, o); assert.equal((await take()).msgs.length, 0, '10분 모은다');
  await now(db); r = await take(); assert.deepEqual(r.msgs.map((m: Record<string, unknown>) => [m.kind, m.names]), [['shop', ['두부', '파']]]);
  // 보내기 전에 취소하거나 산 것은 보내지 않는다
  await rpc('salim_save', { p_key: A, g: G, p_base: 5, p_doc: { items: [item('5', '귤')], asks: [{ ...ask, id: 'y' }] } }, o); await rpc('salim_save', { p_key: A, g: G, p_base: 6, p_doc: { items: [item('5', '귤', true)], asks: [] } }, o); await now(db); assert.equal((await take()).msgs.length, 0);
  // 할 일 알림에 쓸 그룹: 장보기 목록은 보내지 않는다. 1분에 한 번만
  await now(db); r = await take(true); assert.deepEqual([r.groups.length, r.groups[0].subs.length, 'items' in r.groups[0].doc], [1, 2, false]); assert.equal((await take(true)).groups.length, 0); const row = [{ e: 'https://fcm.googleapis.com/a', k: 'k' }]; assert.equal((await rpc('salim_push_claim', { p_secret: S, p_rows: row })).rows.length, 1); assert.equal((await rpc('salim_push_claim', { p_secret: S, p_rows: row })).rows.length, 0);
  assert.ok((await rpc('salim_test', { p_key: B, p_endpoint: 'https://fcm.googleapis.com/b' })).ok); assert.equal((await take()).msgs[0].kind, 'test'); assert.equal((await rpc('salim_test', { p_key: B, p_endpoint: 'https://fcm.googleapis.com/a' })).err, 'nosub');
  await rpc('salim_push_gone', { p_secret: S, p_ends: ['https://fcm.googleapis.com/b'] }); assert.equal((await db.query('select 1 from salim_subs')).rows.length, 1); await db.exec('select salim_tick()');
});
test('조용한 시간이면 끝나는 때로 미룬다', async () => {
  const { db } = await start(), q = async (p: object, t: string) => (await db.query<{ r: Date }>('select salim_quiet($1, $2) as r', [JSON.stringify(p), t])).rows[0].r.toISOString();
  assert.equal(await q({}, '2026-12-28T23:00:00+09:00'), '2026-12-28T22:00:00.000Z'); assert.equal(await q({}, '2026-12-28T06:59:00+09:00'), '2026-12-27T22:00:00.000Z'); assert.equal(await q({}, '2026-12-28T07:00:00+09:00'), '2026-12-27T22:00:00.000Z'); assert.equal(await q({ q1: 13, q2: 15 }, '2026-12-28T13:30:00+09:00'), '2026-12-28T06:00:00.000Z'); assert.equal(await q({ quiet: false }, '2026-12-28T23:00:00+09:00'), '2026-12-28T14:00:00.000Z');
});
