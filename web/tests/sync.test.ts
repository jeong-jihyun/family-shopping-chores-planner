import assert from 'node:assert/strict';
import test from 'node:test';
import { jo } from '../lib/ko.ts';
import { addItem, editItem, emptyHome, removeItem, setFav, toggleItem, moveFav, type Home } from '../lib/shopping.ts';
import { mark, saveChore, tasksOn, unmark } from '../lib/chores.ts';
import { docOf, patch } from '../lib/sync.ts';
const T = '2026-12-28', add = (h: Home, name: string) => addItem(h, { name, qty: 1 }, name).home, names = (h: { items: { name: string }[] }) => h.items.map(x => x.name).sort();
const both = (base: Home, a: (h: Home) => Home, b: (h: Home) => Home) => { const A = a(base), B = b(base); return patch(docOf(A), docOf(base), docOf(B)); };
const base = add(add(emptyHome(), '우유'), '두부');
test('동시에 적은 물건은 둘 다 남는다', () => { assert.deepEqual(names(both(base, h => add(h, '계란'), h => add(h, '대파'))), ['계란', '대파', '두부', '우유']); });
test('한 사람은 담고 한 사람은 메모를 고쳐도 둘 다 남는다', () => { const x = both(base, h => toggleItem(h, '우유', T), h => editItem(h, '우유', { memo: '저지방' })).items.find(i => i.id === '우유')!; assert.deepEqual([x.done, x.memo], [true, '저지방']); });
test('지운 물건은 다른 사람이 고쳐도 되살아나지 않는다', () => { assert.deepEqual(names(both(base, h => removeItem(h, '우유'), h => editItem(h, '우유', { qty: 3 }))), ['두부']); });
test('되돌리기는 내가 한 것만 되돌린다', () => { const mine = removeItem(base, '우유'), later = add(mine, '계란'); assert.deepEqual(names(patch(docOf(later), docOf(mine), docOf(base))), ['계란', '두부', '우유']); });
test('산 횟수는 더하고, 자주 사는 물건은 넣고 뺀 것이 모두 남는다', () => {
  const one = toggleItem(base, '우유', T), again = { ...one, items: one.items.map(i => ({ ...i, done: false })) }; assert.equal(both(again, h => toggleItem(h, '우유', T), h => toggleItem(h, '우유', T)).bought[0].n, 3);
  const f = both(base, h => setFav(h, '대파', true), h => setFav(h, '라면', false)).favs; assert.ok(f.includes('대파') && !f.includes('라면')); assert.equal(both(base, h => h, h => moveFav(h, '계란', -1)).favs[0], '계란');
});
test('집안일 끝냄과 취소가 섞여도 맞다', () => {
  let h: Home = { ...base, members: [{ id: 'a', name: '아빠', color: 0 }], me: 'a' };
  h = saveChore(h, { name: '설거지', time: '19:00', min: 10, days: { 0: 'a' } }, 'c1', T); h = saveChore(h, { name: '빨래', time: '20:00', min: 10, days: { 0: 'a' } }, 'c2', T); const [t1, t2] = tasksOn(h, T);
  assert.equal(Object.keys(both(h, x => mark(x, t1, 'done'), x => mark(x, t2, 'done')).marks).length, 2); const d = mark(h, t1, 'done'); assert.deepEqual(Object.keys(both(d, x => mark(x, t2, 'done'), x => unmark(x, t1.key)).marks), [t2.key]);
});
test('조사', () => { assert.deepEqual([jo('장 볼 것', '이', '가'), jo('준비물', '을', '를'), jo('엄마', '을', '를'), jo('A4', '을', '를')], ['장 볼 것이', '준비물을', '엄마를', 'A4를']); });
