import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMember, emptyChores, mark, removeMember, restoreChores, saveChore, tasksOn, type ChoreState } from '../lib/chores.ts';
import { emptyHome } from '../lib/shopping.ts';
import { applyPlan, asIs, hours, nextWeek, planned, setShare, shareOf, suggest } from '../lib/split.ts';
import { docOf, patch, type Doc } from '../lib/sync.ts';
const WED = '2026-12-23', all = (w: string | null) => Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, w]));
const base = (): ChoreState => { let h = emptyChores(); for (const [n, i] of [['아빠', 'a'], ['엄마', 'b'], ['첫째', 'c'], ['둘째', 'd']]) h = addMember(h, n, i);
  h = saveChore(h, { name: '저녁 준비', time: '18:30', min: 40, days: all('a') }, 'cook', '2026-12-01'); h = saveChore(h, { name: '설거지', time: '19:30', min: 20, days: all('b') }, 'dish', '2026-12-01');
  return saveChore(h, { name: '화장실 청소', time: '14:00', min: 30, days: { 6: null } }, 'bath', '2026-12-01'); };
const load = (h: ChoreState, mine = {}) => suggest(h, WED, mine).reduce<Record<string, number>>((o, p) => ({ ...o, [String(p.who)]: (o[String(p.who)] ?? 0) + p.t.min }), {});

test('몫이 같으면 맡는 시간이 비슷하고, 같은 입력이면 늘 같은 제안', () => {
  const l = load(base()), v = Object.values(l); assert.equal(v.reduce((a, b) => a + b), 450); assert.ok(Math.max(...v) - Math.min(...v) <= 40, JSON.stringify(l)); assert.deepEqual(suggest(base(), WED, {}), suggest(base(), WED, {}));
  assert.deepEqual([nextWeek(base(), WED)[0], nextWeek({ ...base(), weekStart: 6 }, '2026-12-27')[0]], ['2026-12-28', '2027-01-03']);
});
test('몫·어려운 요일·맡지 않을 일·쉬기를 지키고, 직접 정한 것은 남긴다', () => {
  let h = setShare(base(), 'd', { w: 0.4, off: [0, 1], no: ['cook'] }); h = setShare(h, 'c', { w: 0, off: [], no: [] }); const s = suggest(h, WED, { '2026-12-28|cook': 'c' }), l = load(h);
  assert.ok(l.d < l.a && l.d < l.b); assert.ok(!s.some(p => p.who === 'd' && (p.t.chore === 'cook' || ['2026-12-28', '2026-12-29'].includes(p.t.date)))); assert.deepEqual(s.filter(p => p.who === 'c').map(p => [p.t.key, p.own]), [['2026-12-28|cook', true]]);
  for (const id of ['a', 'b', 'd']) h = setShare(h, id, { w: 0, off: [], no: [] }); assert.ok(suggest(h, WED, {}).every(p => p.who === null));
  assert.equal(shareOf(h, { id: 'z', name: '초대 1', color: 0 }).w, 0); assert.equal(shareOf(h, { id: 'z', name: '이모', color: 0 }).w, 1);
});
test('다음 주만: 그다음 주는 원래 담당, 이번 주도 그대로', () => {
  const h = base(), s = suggest(h, WED, {}), n = applyPlan(h, s, WED, false); for (const p of s) assert.equal(tasksOn(n, p.t.date).find(t => t.key === p.t.key)!.who, p.who);
  assert.deepEqual(tasksOn(n, '2027-01-06'), tasksOn(h, '2027-01-06')); assert.deepEqual(tasksOn(n, WED), tasksOn(h, WED)); assert.ok(planned(n, WED)); assert.ok(!planned(h, WED)); assert.ok(!planned(n, '2026-12-30')); assert.deepEqual(asIs(n, WED, {}).map(p => p.who), s.map(p => p.who));
});
test('매주 이대로: 다음 주부터 계속 바뀌고, 이번 주 담당과 끝낸 기록은 그대로', () => {
  let h = base(); h = mark(h, tasksOn(h, '2026-12-21')[0], 'done'); const s = suggest(h, WED, {}), n = applyPlan(applyPlan(h, s, WED, false), s, WED, true);
  for (let i = 21; i < 28; i++) assert.deepEqual(tasksOn(n, `2026-12-${i}`), tasksOn(h, `2026-12-${i}`)); for (const p of s) { const d = Number(p.t.date.slice(8)), later = d >= 28 ? `2027-01-${String(d - 24).padStart(2, '0')}` : `2027-01-${String(d + 7).padStart(2, '0')}`; assert.equal(tasksOn(n, later).find(t => t.chore === p.t.chore)!.who, p.who); assert.equal(tasksOn(n, p.t.date).find(t => t.key === p.t.key)!.who, p.who); }
  assert.ok(planned(n, '2027-02-01'));
});
test('나눈 뒤 집안일의 담당을 고치면 고친 것을 따른다', () => {
  const n = applyPlan(base(), suggest(base(), WED, { '2026-12-28|cook': 'b' }), WED, false), e = saveChore(n, { name: '저녁 준비', time: '18:30', min: 40, days: { ...all('a'), 0: 'd' } }, 'cook', WED);
  assert.equal(tasksOn(e, '2026-12-28').find(t => t.chore === 'cook')!.who, 'd'); assert.deepEqual(tasksOn(e, '2026-12-29'), tasksOn(n, '2026-12-29')); assert.equal(saveChore(n, { name: '저녁밥', time: '18:30', min: 40, days: all('a') }, 'cook', WED).moves, n.moves);
});
test('되살리기, 이름표 떼기, 두 폰에서 함께', () => {
  let h = applyPlan(setShare(base(), 'd', { w: 0.4, off: [2], no: ['bath'] }), suggest(base(), WED, {}), WED, true); assert.deepEqual(restoreChores(JSON.parse(JSON.stringify(h))), h); assert.equal(removeMember(h, 'd').shares.d, undefined);
  assert.deepEqual(restoreChores({ members: [{ id: 'a', name: '나' }], shares: { a: { w: 9 }, z: { w: 1 } }, plan: 3 }).shares, {}); assert.equal(hours(185), '3시간 5분'); assert.equal(hours(120), '2시간'); assert.equal(hours(45), '45분');
  const s = docOf({ ...emptyHome(), ...base() }), a = docOf({ ...emptyHome(), ...setShare(base(), 'a', { w: 0.7, off: [], no: [] }) }), b = docOf({ ...emptyHome(), ...setShare(base(), 'b', { w: 0, off: [], no: [] }) }); assert.deepEqual(Object.keys(patch(b, s, a).shares).sort(), ['a', 'b']);
  const { shares: _1, plan: _2, ...old } = s; assert.deepEqual(patch(old as Doc, old as Doc, a).shares, a.shares);
});
