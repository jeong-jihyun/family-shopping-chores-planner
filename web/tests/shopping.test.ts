import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addItem, checkInput, clearDone, editItem, emptyHome, guessCorner, left, parseLine, restore, setFav, tidy, toggleItem } from '../lib/shopping.ts';
import { dayKey } from '../lib/day.ts';

test('이름 뒤 숫자는 수량', () => {
  assert.deepEqual(parseLine('두부 2'), { name: '두부', qty: 2 });
  assert.deepEqual(parseLine(' 저지방  우유 3개 '), { name: '저지방 우유', qty: 3 });
  assert.deepEqual(parseLine('우유 1L'), { name: '우유 1L', qty: 1 });
  assert.deepEqual(parseLine('두부 0'), { name: '두부 0', qty: 1 });
  assert.deepEqual(parseLine('쌀 100'), { name: '쌀 100', qty: 1 });
  assert.equal(parseLine('   '), null);
});
test('같은 물건은 수량만 늘고 99를 넘지 않는다', () => {
  let h = addItem(emptyHome(), { name: '우유', qty: 2 }, 'a').home;
  const r = addItem(h, { name: '우유', qty: 98 }, 'b');
  assert.equal(r.home.items.length, 1); assert.equal(r.merged?.qty, 99);
  h = toggleItem(h, 'a', '2026-12-26');
  assert.equal(addItem(h, { name: '우유', qty: 1 }, 'c').home.items.length, 2);
  const m = addItem(emptyHome(), { name: '우유', qty: 1, memo: '저지방' }, 'a').home;
  assert.equal(addItem(m, { name: '우유', qty: 1, memo: '초코' }, 'b').home.items.length, 2);
});
test('입력 규칙', () => {
  assert.equal(checkInput('우유', 1), null);
  assert.match(checkInput(' ', 1)!, /이름/);
  for (const q of [0, 100, 1.5, NaN]) assert.match(checkInput('우유', q)!, /수량/);
});
test('담은 물건은 다음 날 정리되고 안 산 물건은 남는다', () => {
  let h = addItem(emptyHome(), { name: '우유', qty: 1 }, 'a').home; h = addItem(h, { name: '두부', qty: 1 }, 'b').home;
  h = toggleItem(h, 'a', '2026-12-31');
  assert.equal(tidy(h, '2026-12-31'), h);
  assert.deepEqual(tidy(h, '2027-01-01').items.map(x => x.id), ['b']);
  assert.deepEqual(clearDone(h).items.map(x => x.id), ['b']); assert.equal(left(h).length, 1);
  assert.equal(toggleItem(h, 'a', '2026-12-31').items[1].doneAt, null);
});
test('코너 추측', () => { assert.deepEqual(['대파', '삼겹살', '계란', '두부', '주방 세제', '우유비누', '꽃다발'].map(guessCorner), [0, 1, 2, 3, 4, 4, 5]); });
test('깨진 저장값에서 쓸 것만 살린다', () => {
  assert.deepEqual(restore('x'), emptyHome());
  const h = restore({ house: '', items: [{ id: '1', name: '우유', qty: -1, corner: 77 }, { name: 'x' }, null], favs: ['김', 3] });
  assert.equal(h.house, '우리집'); assert.equal(h.items.length, 1); assert.equal(h.items[0].qty, 1); assert.equal(h.items[0].corner, 2); assert.deepEqual(h.favs, ['김']);
});
test('고치기와 자주 사는 물건', () => {
  const h = editItem(addItem(emptyHome(), { name: '우유', qty: 1 }, 'a').home, 'a', { qty: 5 }); assert.equal(h.items[0].qty, 5);
  assert.equal(setFav(h, '우유', true).favs.length, h.favs.length); assert.ok(!setFav(h, '우유', false).favs.includes('우유'));
});
test('날짜는 폰 시각 기준', () => { assert.equal(dayKey(new Date(2026, 0, 5, 1)), '2026-01-05'); });
