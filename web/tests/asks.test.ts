import assert from 'node:assert/strict';
import test from 'node:test';
import { answerAsk, answered, choices, inbox, live, sendAsk, sent, taskOf } from '../lib/asks.ts';
import { emptyChores, mark, restoreChores, saveChore, tidyChores, type ChoreState } from '../lib/chores.ts';
import { docOf, patch } from '../lib/sync.ts';
import { emptyHome, restore } from '../lib/shopping.ts';
const D = '2026-12-28', NOW = new Date(2026, 11, 28, 12).getTime(), H = 3_600_000; // 월요일
const base = (): ChoreState => { let h: ChoreState = { ...emptyChores(), members: [{ id: 'a', name: '아빠', color: 0 }, { id: 'b', name: '엄마', color: 1 }], me: 'a' }; h = saveChore(h, { name: '저녁 설거지', time: '19:30', min: 20, days: { 0: 'a' } }, 'dish', D); return saveChore(h, { name: '빨래 개기', time: '20:00', min: 15, days: { 1: 'b', 3: 'b' } }, 'fold', D); };
const as = (h: ChoreState, me: string) => ({ ...h, me }), dish = `${D}|dish`, fold = '2026-12-29|fold';
const ask = (h: ChoreState, b: string | null = fold) => sendAsk(h, taskOf(h, dish)!, b ? taskOf(h, b) : null, 'b', ' 약속이 있어요 ', 'x', NOW);
test('부탁하고 받으면 두 일의 담당이 바뀐다', () => {
  const h = ask(base()); assert.equal(taskOf(h, dish)!.who, 'a', '받기 전에는 그대로'); assert.equal(inbox(as(h, 'b'), D, NOW).length, 1); assert.equal(inbox(h, D, NOW).length, 0); assert.equal(sent(h, D, NOW)[0].why, '약속이 있어요');
  const y = answerAsk(as(h, 'b'), 'x', true, D, NOW); assert.deepEqual([taskOf(y, dish)!.who, taskOf(y, fold)!.who, taskOf(y, '2026-12-31|fold')!.who], ['b', 'a', 'b'], '그날 것만'); assert.equal(answered(as(y, 'a')).length, 1); assert.equal(inbox(y, D, NOW).length, 0);
  const n = answerAsk(as(h, 'b'), 'x', false, D, NOW); assert.equal(taskOf(n, dish)!.who, 'a'); assert.equal(n.asks[0].st, 'no');
  const only = answerAsk(as(ask(base(), null), 'b'), 'x', true, D, NOW); assert.deepEqual([taskOf(only, dish)!.who, taskOf(only, fold)!.who], ['b', 'b']);
});
test('24시간이 지나거나 그사이 일이 바뀌면 저절로 사라진다', () => {
  const h = ask(base()); assert.equal(live(h, h.asks[0], D, NOW + 24 * H - 1), true); assert.equal(live(h, h.asks[0], D, NOW + 24 * H), false); assert.equal(live(h, h.asks[0], '2026-12-29', NOW), false, '지난 일');
  const done = mark(h, taskOf(h, dish)!, 'done'); assert.equal(live(done, done.asks[0], D, NOW), false); assert.equal(answerAsk(as(done, 'b'), 'x', true, D, NOW).asks[0].st, 'wait', '끝낸 일은 못 바꾼다');
  const out = { ...h, members: h.members.slice(0, 1) }; assert.equal(live(out, out.asks[0], D, NOW), false); assert.equal(tidyChores(h, '2026-12-30').asks.length, 1); assert.equal(tidyChores(h, '2026-12-31').asks.length, 0);
});
test('부탁이 걸린 일은 고를 수 없고, 이상한 값은 버린다', () => {
  const h = base(); assert.deepEqual(choices(h, 'b', D, NOW).map(t => t.key), [fold, '2026-12-31|fold']); assert.deepEqual(choices(ask(h), 'b', D, NOW).map(t => t.key), ['2026-12-31|fold']);
  const r = restoreChores({ ...ask(h), asks: [...ask(h).asks, { id: 'y', from: 'z', to: 'b', a: dish, b: null, at: 1, st: 'wait' }, { id: 'q', from: 'a', to: 'b', a: 'x', b: null, at: 1, st: 'wait' }, null] } as unknown as Record<string, unknown>); assert.deepEqual(r.asks.map(x => x.id), ['x']); assert.deepEqual(r.asks, ask(h).asks);
});
test('동시에 고쳐도 부탁과 답이 합쳐진다', () => {
  const old = { ...emptyHome(), ...base() }, { asks: _, ...noAsks } = docOf(old), a = docOf({ ...old, ...ask(base()) }); assert.equal(patch(noAsks as typeof a, docOf(old), a).asks.length, 1, '예전 화면이 저장한 것 위에도');
  const y = docOf({ ...old, ...answerAsk(as(ask(base()), 'b'), 'x', true, D, NOW) }), m = patch({ ...a, favs: ['김'] }, a, y); assert.deepEqual([m.asks[0].st, m.moves[dish], m.favs[0]], ['ok', 'b', '김']);
  assert.equal(restore({ items: [{ id: '1', name: '우유', done: true, guest: true }] }).items[0].guest, true);
});
