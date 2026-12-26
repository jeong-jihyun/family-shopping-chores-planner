import assert from 'node:assert/strict';
import { test } from 'node:test';
import { match, suggest } from '../lib/suggest.ts';
import { addItem, checkFav, cornerOf, editItem, emptyHome, guessCorner, moveFav, restore, setFav, tidy, toggleItem } from '../lib/shopping.ts';
import { WORDS } from '../lib/words.ts';

test('한글을 치는 도중에도 찾는다', () => {
  for (const q of ['우', '웅', 'ㅇㅇ', 'ㅇ', '우유', '우 유']) assert.equal(match('우유', q), 0, q);
  assert.equal(match('계란', '계라'), 0); assert.equal(match('계란', 'ㄱㄹ'), 0); assert.equal(match('바나나', '밥'), -1);
  assert.equal(match('방울토마토', '토마'), 1); assert.equal(match('닭고기', '달ㄱ'), 0); assert.equal(match('사과', '삭'), 0);
  assert.equal(match('사과', '사고'), 0); assert.equal(match('우유', ''), -1); assert.equal(match('우유', '.*'), -1);
});
test('자주 사는 것, 샀던 것, 기본 낱말 순서로 추천', () => {
  let h = setFav(emptyHome(), '양배추즙', true);
  for (const [i, n] of ['양갱', '양갱', '양말'].entries()) h = toggleItem(addItem(h, { name: n, qty: 1 }, `${i}`).home, `${i}`, '2026-12-26');
  assert.deepEqual(suggest(h, '양', 5), ['양파', '양배추즙', '양갱', '양말', '양배추']);
  assert.equal(new Set(suggest(h, 'ㅇ', 99)).size, suggest(h, 'ㅇ', 99).length);
});
test('적기만 하고 지운 물건은 배우지 않고, 담음을 취소하면 되돌린다', () => {
  let h = addItem(emptyHome(), { name: '오타물건', qty: 1 }, 'a').home; assert.deepEqual(suggest(h, '오타'), []);
  h = toggleItem(h, 'a', '2026-12-26'); assert.deepEqual(suggest(h, '오타'), ['오타물건']);
  assert.deepEqual(toggleItem(h, 'a', '2026-12-26').bought, []); assert.equal(tidy(h, '2026-12-27').bought.length, 1);
});
test('고친 코너를 다음에도 쓴다', () => {
  let h = editItem(addItem(emptyHome(), { name: '두부', qty: 1 }, 'a').home, 'a', { corner: 0 }); h = toggleItem(h, 'a', '2026-12-26');
  assert.equal(cornerOf(h, '두부'), 0); assert.equal(addItem(h, { name: '두부', qty: 1 }, 'b').home.items[0].corner, 0);
});
test('자주 사는 물건 등록 규칙과 순서', () => {
  let h = emptyHome(); assert.match(checkFav(h, '우유')!, /이미/); assert.match(checkFav(h, ' ')!, /이름/); assert.equal(checkFav(h, '참기름'), null);
  assert.deepEqual(moveFav(h, '계란', -1).favs.slice(0, 2), ['계란', '우유']); assert.equal(moveFav(h, '우유', -1), h);
  for (let i = 0; i < 22; i++) h = setFav(h, `물건${i}`, true); assert.match(checkFav(h, '참기름')!, /30개/);
});
test('1단계 첫 배포 때 저장된 값도 그대로 열린다', () => {
  const h = restore({ v: 1, house: '집', items: [], favs: ['우유', '우유'] }); assert.deepEqual(h.bought, []); assert.deepEqual(h.favs, ['우유']);
});
test('기본 낱말에 중복이 없다', () => { assert.equal(new Set(WORDS.map(w => w.name)).size, WORDS.length); assert.equal(guessCorner('배'), 0); assert.equal(guessCorner('주방 세제'), 4); });
