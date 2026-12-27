import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMember, emptyChores, mark, missed, removeMember, removeOnce, restoreChores, saveChore, tasksOn, tidyChores, type ChoreState } from '../lib/chores.ts';
import { checkJob, landing, pickOne, pointed, putJob } from '../lib/roulette.ts';
import { emptyHome } from '../lib/shopping.ts';
import { docOf, patch, type Doc } from '../lib/sync.ts';
const SAT = '2026-12-26', SUN = '2026-12-27';
const base = (): ChoreState => saveChore(addMember(addMember(emptyChores(), '아빠', 'a'), '첫째', 'b'), { name: '분리수거', time: '20:00', min: 15, days: { 5: 'a' } }, 'trash', '2026-12-01');

test('고르게 뽑는다. 넘치는 값은 버린다', () => {
  const c = [0, 0, 0]; for (let i = 0; i < 30000; i++) c[pickOne(3)]++; for (const n of c) assert.ok(Math.abs(n - 10000) < 500, String(c));
  const q = [2 ** 32 - 1, 7]; assert.equal(pickOne(3, () => q.shift()!), 1);
});
test('바늘은 늘 뽑힌 사람 칸에서 멈추고, 매번 앞으로 여섯 바퀴쯤 돈다', () => {
  for (let n = 2; n <= 12; n++) { let rot = 0; for (let w = 0; w < n; w++) for (const off of [-1, 0, 0.9, 1]) { const to = landing(rot, w, n, off); assert.equal(pointed(to, n), w); assert.ok(to - rot > 1900 && to - rot < 3000); rot = to; } }
});
test('새로 적은 일은 오늘 하루만, 목록에 있는 오늘 일은 이번 담당만 바뀐다', () => {
  const h = putJob(base(), ' 베란다 청소 ', 'b', SAT, 'o1'), t = tasksOn(h, SAT)[0]; assert.deepEqual([t.name, t.who, t.once], ['베란다 청소', 'b', true]); assert.equal(tasksOn(h, SUN).length, 0); assert.equal(tasksOn(h, '2027-01-02').length, 1);
  const m = putJob(base(), '분리수거', 'b', SAT, 'o2'); assert.equal(m.once.length, 0); assert.equal(tasksOn(m, SAT)[0].who, 'b'); assert.equal(tasksOn(m, '2027-01-02')[0].who, 'a');
  assert.equal(putJob(base(), '분리수거', 'b', SUN, 'o3').once.length, 1); const again = putJob(h, '베란다 청소', 'a', SAT, 'o4'); assert.equal(again.once.length, 1); assert.equal(tasksOn(again, SAT)[0].who, 'a');
  assert.equal(putJob(mark(h, t, 'done'), '베란다 청소', 'a', SAT, 'o5').once.length, 2);
  assert.match(checkJob('  ')!, /적어/); assert.match(checkJob('가'.repeat(21))!, /20자/); assert.equal(checkJob('가'), null);
});
test('끝냄·지난 일·지우기·이름표 떼기·정리·되살리기', () => {
  const h = putJob(base(), '창고 정리', 'a', SAT, 'o1'), t = tasksOn(h, SAT)[0]; assert.deepEqual(missed(h, SUN).map(x => x.name), ['창고 정리', '분리수거']);
  const d = mark(h, t, 'done'); assert.equal(tasksOn(d, SAT).at(-1)!.mark?.who, '아빠'); const r = removeOnce(d, t); assert.deepEqual([r.once, r.marks], [[], {}]);
  assert.equal(removeMember({ ...h, me: 'b' }, 'a').once[0].who, null); assert.equal(tidyChores(h, '2027-04-01').once.length, 0); assert.deepEqual(restoreChores(JSON.parse(JSON.stringify(h))), h);
  assert.deepEqual(restoreChores({ once: [{ id: 'x', name: '일', date: '어제' }, 3] }).once, []);
});
test('두 폰에서 동시에 뽑아도 둘 다 남고, 예전 저장값과도 합쳐진다', () => {
  const s = docOf({ ...emptyHome(), ...base() }), a = { ...s, ...putJob({ ...emptyHome(), ...base() }, '가', 'a', SAT, 'o1') }, b = { ...s, ...putJob({ ...emptyHome(), ...base() }, '나', 'b', SAT, 'o2') };
  const m = patch(docOf(b), s, docOf(a)); assert.deepEqual(m.once.map(x => x.name).sort(), ['가', '나']); assert.deepEqual(patch(m, docOf(a), s).once.map(x => x.name), ['나']);
  const { once: _, ...old } = s; assert.equal(patch(old as Doc, old as Doc, docOf(a)).once.length, 1);
});
