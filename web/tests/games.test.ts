import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deal, flip, flipAll, ladder, ROWS, walk, winnerOf } from '../lib/games.ts';
test('사다리: 모두 다른 칸에 닿고, 뽑힌 사람이 당첨 칸에 닿는다', () => {
  for (let t = 0; t < 1500; t++) { const n = 2 + (t % 11), w = t % n, l = ladder(n, w), ends = Array.from({ length: n }, (_, i) => walk(l.rungs, i)[ROWS]); assert.equal(new Set(ends).size, n); assert.equal(ends[w], l.end); for (let i = 0; i < n - 1; i++) assert.ok(l.rungs.some(q => q[1] === i)); for (const [k, i] of l.rungs) assert.ok(!l.rungs.some(q => q[0] === k && q[1] === i + 1)); }
});
test('카드: 차례대로 뒤집고, 당첨이 나오면 멈추고, 마지막 한 장은 저절로 정해진다', () => {
  let d = deal(4, () => 2); assert.equal(winnerOf(d), null); d = flip(d, 0); assert.deepEqual([d.who, d.by], [[0, null, null, null], 1]); assert.equal(flip(d, 0), d); const h = flip(d, 2); assert.equal(winnerOf(h), 1); assert.equal(flip(h, 1), h);
  d = flip(flip(d, 1), 3); assert.equal(winnerOf(d), 3); assert.deepEqual(d.who, [0, 1, 3, 2]);
  assert.equal(winnerOf(flip(deal(2, () => 1), 0)), 1);
});
test('카드: 어떻게 고르든 모두 같은 확률', () => {
  for (const play of [(n: number) => { let d = deal(n); for (let i = 0; winnerOf(d) === null; i++) d = flip(d, i); return d; }, (n: number) => flipAll(deal(n)), (n: number) => flipAll(flip(deal(n), 1))]) {
    const c = [0, 0, 0, 0]; for (let i = 0; i < 20000; i++) { const d = play(4); c[winnerOf(d)!]++; } for (const x of c) assert.ok(Math.abs(x - 5000) < 350, String(c));
  }
  const a = flipAll(flip(deal(5, () => 4), 1)); assert.deepEqual([...a.who].sort(), [0, 1, 2, 3, 4]);
});
