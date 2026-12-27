// 저장소 규칙 시험. 실제와 같은 SQL을 메모리 Postgres(PGlite)에 넣고 부른다
import assert from 'node:assert/strict';
import test from 'node:test';
import { open } from '../scripts/fake-db.mjs';
const A = 'a'.repeat(64), B = 'b'.repeat(64), C = 'c'.repeat(64), U = '00000000-0000-4000-8000-00000000000a', V = '00000000-0000-4000-8000-00000000000b', G = '11111111-1111-4111-8111-111111111111';
const base = { p_id: G, p_kind: 'fam', p_name: '우리집', p_shop: true, p_task: true, p_doc: { items: [] }, p_members: [{ id: 'm1', name: '아빠', color: 0 }, { id: 'm2', name: '둘째', color: 1 }], p_me: 'm1' };
test('그룹, 초대, 들어오기, 저장, 내보내기', async () => {
  const { rpc } = await open(); const o = { user: U }, k = { p_key: A };
  assert.equal((await rpc('salim_create', base)).err, 'login');
  assert.equal((await rpc('salim_create', { ...base, p_shop: false, p_task: false }, o)).err, 'bad');
  assert.ok((await rpc('salim_create', base, o)).ok); assert.ok((await rpc('salim_create', base, o)).ok, '다시 보내도 하나');
  let p = await rpc('salim_pull', { p_key: A }, o); assert.equal(p.groups.length, 1); assert.equal(p.groups[0].mine, true); assert.equal(p.groups[0].members[1].on, false);
  assert.equal((await rpc('salim_pull', { p_key: B })).groups.length, 0, '남의 그룹은 안 보임'); assert.equal((await rpc('salim_save', { p_key: B, g: G, p_base: 1, p_doc: {} })).err, 'out');
  // 이름표에 코드 붙이기 → 로그인 없이 들어오기
  const { code } = await rpc('salim_code', { ...k, g: G, p_id: 'm2' }, o); assert.match(code, /^[A-Z2-9]{6}$/); assert.equal((await rpc('salim_code', { ...k, g: G, p_id: 'm2' }, o)).code, code, '같은 코드 유지');
  const s = await rpc('salim_peek', { p_key: B, p_code: code.toLowerCase() }); assert.deepEqual([s.name, s.who, s.from, s.in], ['우리집', '둘째', '아빠', false]); assert.equal(JSON.stringify(s).includes(code), false);
  assert.equal((await rpc('salim_join', { p_key: 'short', p_code: code, p_name: '둘째' })).err, 'bad'); assert.equal((await rpc('salim_join', { p_key: B, p_code: code, p_name: '아빠' })).err, 'name');
  assert.ok((await rpc('salim_join', { p_key: B, p_code: code, p_name: '막내' })).ok); assert.equal((await rpc('salim_join', { p_key: C, p_code: code, p_name: '남' })).err, 'code', '한 번만 쓰는 코드');
  p = await rpc('salim_pull', { p_key: B }); assert.deepEqual([p.groups[0].me, p.groups[0].mine], ['m2', false]);
  // 동시에 고치면 최신을 돌려준다, 같은 버전이면 doc을 안 보낸다
  assert.equal((await rpc('salim_save', { p_key: B, g: G, p_base: 1, p_doc: { a: 1 } })).ver, 2); const c = await rpc('salim_save', { ...k, g: G, p_base: 1, p_doc: { b: 1 } }, o); assert.deepEqual([c.ok, c.ver, c.doc], [undefined, 2, { a: 1 }]);
  assert.equal((await rpc('salim_pull', { p_key: B, p_have: { [G]: 2 } })).groups[0].doc, null);
  // 권한: 이름과 기능은 만든 사람만, 초대와 내보내기는 모두, 만든 사람은 못 내보냄
  assert.equal((await rpc('salim_update', { p_key: B, g: G, p_name: 'x', p_shop: true, p_task: true })).err, 'owner'); assert.equal((await rpc('salim_drop', { p_key: B, g: G })).err, 'owner'); assert.equal((await rpc('salim_remove', { p_key: B, g: G, p_id: 'm1' })).err, 'owner');
  assert.ok((await rpc('salim_update', { ...k, g: G, p_name: '새집', p_shop: true, p_task: false }, o)).ok); assert.equal((await rpc('salim_update', { ...k, g: G, p_name: '새집', p_shop: false, p_task: false }, o)).err, 'bad');
  const inv = await rpc('salim_invite', { p_key: B, g: G, p_id: 'm3', p_name: '할머니' }); assert.ok(inv.code); assert.equal((await rpc('salim_invite', { p_key: B, g: G, p_id: 'm4', p_name: '할머니' })).err, 'name');
  assert.ok((await rpc('salim_remove', { p_key: B, g: G, p_id: 'm3' })).ok); assert.equal((await rpc('salim_peek', { p_key: C, p_code: inv.code })).err, 'code', '지운 초대는 못 씀');
  // 폰을 바꾼 사람: 만든 사람이 새 코드를 주면 옛 폰은 끊긴다
  const third = await rpc('salim_invite', { ...k, g: G, p_id: 'm5', p_name: '이웃' }, o); const E = 'e'.repeat(64); assert.ok((await rpc('salim_join', { p_key: E, p_code: third.code, p_name: '이웃' })).ok); assert.equal((await rpc('salim_code', { p_key: E, g: G, p_id: 'm2' })).err, 'owner', '남의 코드는 만든 사람만'); assert.ok((await rpc('salim_code', { p_key: E, g: G, p_id: 'm5' })).ok, '내 폰 옮기기는 스스로'); assert.ok((await rpc('salim_remove', { ...k, g: G, p_id: 'm5' }, o)).ok);
  const again = await rpc('salim_code', { ...k, g: G, p_id: 'm2' }, o); assert.ok((await rpc('salim_join', { p_key: C, p_code: again.code, p_name: '막내' })).ok);
  assert.equal((await rpc('salim_pull', { p_key: B })).groups.length, 0); assert.equal((await rpc('salim_pull', { p_key: C })).groups[0].me, 'm2');
  assert.ok((await rpc('salim_remove', { ...k, g: G, p_id: 'm2' }, o)).ok); assert.equal((await rpc('salim_save', { p_key: C, g: G, p_base: 2, p_doc: {} })).err, 'out', '내보내면 바로 못 씀');
  // 12명까지
  for (let i = 0; i < 11; i++) assert.ok((await rpc('salim_invite', { ...k, g: G, p_id: `n${i}`, p_name: `사람${i}`, p_code: false }, o)).ok); assert.equal((await rpc('salim_invite', { ...k, g: G, p_id: 'nn', p_name: '열셋째' }, o)).err, 'full');
  assert.equal((await rpc('salim_drop', { p_key: C, g: G }, { user: V })).err, 'owner'); assert.ok((await rpc('salim_drop', { ...k, g: G }, o)).ok); assert.equal((await rpc('salim_pull', k, o)).groups.length, 0);
});
test('코드를 마구 넣으면 막고, 표와 안쪽 함수는 직접 못 쓴다', async () => {
  const { rpc, db } = await open(); const h = { headers: { 'cf-connecting-ip': '1.1.1.1' } };
  for (let i = 0; i < 10; i++) assert.equal((await rpc('salim_peek', { p_key: B, p_code: 'ZZZZZZ' }, h)).err, 'code');
  assert.equal((await rpc('salim_peek', { p_key: B, p_code: 'ZZZZZZ' }, h)).err, 'slow'); assert.equal((await rpc('salim_peek', { p_key: B, p_code: 'ZZZZZZ' }, { headers: { 'cf-connecting-ip': '2.2.2.2' } })).err, 'code');
  for (const role of ['anon', 'authenticated']) { await db.exec(`set role ${role}`); for (const q of ['select * from salim_groups', 'select * from salim_members', 'delete from salim_tries', "select salim_me('x', gen_random_uuid())", 'select salim_new_code()', 'select salim_wrong()']) await assert.rejects(db.query(q), /permission denied/); await db.exec('reset role'); }
});
