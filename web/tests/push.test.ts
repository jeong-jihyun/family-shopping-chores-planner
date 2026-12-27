import assert from 'node:assert/strict';
import test from 'node:test';
import { alarms, isQuiet, noteOf, PREFS, type Group, type Msg, type Prefs } from '../lib/push.ts';
const at = (s: string) => Date.parse(`2026-12-28T${s}:00+09:00`);
const group = (prefs: Partial<Prefs> = {}, marks = {}): Group[] => [{ id: 'g', name: '우리집', members: [{ id: 'a', name: '아빠', color: 0 }, { id: 'b', name: '엄마', color: 1 }], subs: [{ endpoint: 'e', p256dh: 'p', auth: 'x', me: 'a', prefs }],
  doc: { chores: [{ id: 'dish', name: '저녁 설거지', time: '19:30', min: 20, slots: [{ d: 0, who: 'a', since: '2026-12-01' }] }, { id: 'fold', name: '빨래 개기', time: '19:30', min: 15, slots: [{ d: 0, who: 'b', since: '2026-12-01' }] }, { id: 'n', name: '문단속', time: '00:10', min: 5, slots: [{ d: 1, who: 'a', since: '2026-12-01' }] }], once: [{ id: 'o', date: '2026-12-28', name: '베란다 청소', who: 'a' }], marks } }];
const k = (g: Group[], t: string) => alarms(g, at(t)).map(a => a.k);
test('하기 30분 전: 내 일만, 끝낸 일과 조용한 시간은 뺀다', () => {
  assert.deepEqual(k(group(), '18:59'), []); assert.deepEqual(k(group(), '19:00'), ['2026-12-28|dish|g']); assert.deepEqual(k(group(), '19:29'), ['2026-12-28|dish|g']); assert.deepEqual(k(group(), '19:30'), []);
  assert.deepEqual(k(group({}, { '2026-12-28|dish': { st: 'done', by: 'a', who: '아빠', name: '저녁 설거지', min: 20 } }), '19:10'), []); assert.deepEqual(k(group({ q1: 19, q2: 21 }), '19:10'), []); assert.deepEqual(k(group({ task: false }), '19:10'), []);
  assert.deepEqual(k(group(), '23:50'), [], '밤 10시 뒤'); assert.deepEqual(k(group({ quiet: false }), '23:50'), ['2026-12-29|n|g'], '자정을 넘는 일');
  assert.equal(alarms(group(), at('19:05'))[0].note.body, '19:30, 약 20분');
});
test('아침에 한 번: 고른 시각에만', () => {
  const g = group({ mode: 'morning', hour: 6 }); assert.deepEqual(k(g, '05:55'), []); assert.deepEqual(k(g, '06:05'), ['2026-12-28|am|g']); assert.deepEqual(k(g, '07:00'), []); assert.deepEqual(k(g, '19:10'), []);
  assert.deepEqual([alarms(g, at('06:00'))[0].note.title, alarms(g, at('06:00'))[0].note.body], ['오늘 할 일 2개', '베란다 청소, 저녁 설거지 19:30']);
});
test('알림 글', () => {
  const m = (p: Partial<Msg>) => noteOf({ endpoint: '', p256dh: '', auth: '', kind: 'ask', g: 'g', group: '우리집', gk: 'fam', ask: { id: 'x', an: '저녁 설거지', bn: '분리수거', st: 'wait' }, who: '아빠', names: null, ...p });
  assert.equal(m({})!.body, '아빠가 저녁 설거지와 분리수거를 바꾸고 싶어 해요'); assert.equal(m({ who: '둘째 딸', ask: { id: 'x', an: '빨래', bn: '', st: 'wait' } })!.body, '둘째 딸이 빨래를 부탁했어요');
  assert.equal(m({ kind: 'answer', ask: { id: 'x', an: '저녁 설거지', bn: '분리수거', st: 'ok' } })!.body, '저녁 설거지는 아빠가 맡아요. 나는 분리수거를 맡아요'); assert.equal(m({ kind: 'answer', ask: { id: 'x', an: '빨래', bn: '', st: 'no' } })!.title, '이번엔 어렵대요');
  assert.equal(m({ kind: 'shop', names: ['우유', '두부', '파', '김'] })!.body, '우유, 두부 외 2개'); assert.equal(m({ kind: 'shop', names: null }), null); assert.equal(m({ ask: null }), null); assert.equal(m({})!.url, '/?g=g');
  assert.ok(isQuiet(PREFS, 23) && isQuiet(PREFS, 6) && !isQuiet(PREFS, 7) && !isQuiet(PREFS, 21));
});
