import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMember, freeName, guestName, renameMember, checkChore, checkMember, draftOf, emptyChores, mark, missed, moveOnce, picOf, removeChore, removeMember, restoreChores, saveChore, tasksOn, tidyChores, unmark, type ChoreState } from '../lib/chores.ts';
import { addDays, dow, weekOf } from '../lib/day.ts';
import { emptyHome, restore } from '../lib/shopping.ts';

// 2026-12-21 월 ~ 12-27 일, 오늘은 26일 토요일
const MON = '2026-12-21', WED = '2026-12-23', SAT = '2026-12-26';
const base = (today = MON): ChoreState => {
  let h = addMember(addMember(emptyChores(), '아빠', 'a'), '첫째', 'b');
  h = saveChore(h, { name: '분리수거', time: '20:00', min: 15, days: { 2: 'a', 5: 'b' } }, 'trash', today);
  return saveChore(h, { name: '저녁 설거지', time: '19:30', min: 20, days: { 0: 'a', 1: 'b', 2: null, 5: 'a' } }, 'dish', today);
};
const names = (h: ChoreState, d: string) => tasksOn(h, d).map(t => `${t.name}:${t.who}`);

test('날짜 계산: 해와 달이 바뀌어도, 한 주 시작 요일대로', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(addDays('2028-03-01', -1), '2028-02-29'); assert.equal(dow(MON), 0); assert.equal(dow('2027-01-03'), 6);
  assert.deepEqual([weekOf(SAT, 0)[0], weekOf(SAT, 0)[6]], [MON, '2026-12-27']); assert.deepEqual([weekOf(SAT, 6)[0], weekOf(SAT, 6)[6]], ['2026-12-20', SAT]); assert.equal(weekOf('2026-12-27', 6)[0], '2026-12-27');
});
test('요일마다 정한 담당대로, 시각 순서로 나온다', () => {
  assert.deepEqual(names(base(), WED), ['저녁 설거지:null', '분리수거:a']); assert.deepEqual(names(base(), SAT), ['저녁 설거지:a', '분리수거:b']); assert.deepEqual(names(base(), '2026-12-24'), []);
});
test('오늘 만든 집안일은 지난 요일에 못 한 일로 나오지 않는다', () => {
  assert.deepEqual(missed(base(SAT), SAT), []);
  let h = base(); const d = draftOf(h.chores[0]); h = saveChore(h, { ...d, days: { ...d.days, 3: 'a' } }, 'trash', SAT);
  assert.ok(!missed(h, SAT).some(t => t.date === '2026-12-24')); assert.ok(names(h, '2026-12-31').includes('분리수거:a'));
});
test('못 한 일: 이번 주의 내 일과 담당 없는 일만, 지난주 것은 묻지 않는다', () => {
  const h = base('2026-12-01'); assert.deepEqual(missed(h, SAT).map(t => `${t.date.slice(8)} ${t.name}`), ['21 저녁 설거지', '23 저녁 설거지', '23 분리수거']);
  assert.deepEqual(missed(h, '2026-12-28'), []);
  const t = missed(h, SAT)[0]; assert.equal(missed(mark(h, t, 'skip'), SAT).length, 2); assert.equal(missed(mark(h, t, 'done'), SAT).length, 2);
});
test('끝냄, 대신 끝냄, 취소', () => {
  const h = base(), t = tasksOn(h, SAT)[0], d = mark(h, t, 'done', 'b');
  const x = tasksOn(d, SAT).find(y => y.key === t.key)!; assert.equal(x.who, 'b'); assert.equal(x.mark?.who, '첫째'); assert.equal(tasksOn(d, SAT)[1].key, t.key); assert.deepEqual(unmark(d, t.key).marks, {});
  const free = tasksOn(h, WED)[0]; assert.equal(mark(h, free, 'done').marks[free.key].by, 'a');
});
test('이번만 바꾼 담당은 다음 주에 원래대로', () => {
  const h = moveOnce(base(), `${SAT}|trash`, 'a'); assert.ok(names(h, SAT).includes('분리수거:a')); assert.ok(names(h, addDays(SAT, 7)).includes('분리수거:b'));
  assert.ok(names(moveOnce(base(), `${SAT}|trash`, null), SAT).includes('분리수거:null'));
});
test('집안일과 이름표를 지워도 끝낸 기록은 남는다', () => {
  let h = base(); h = mark(h, tasksOn(h, SAT)[1], 'done'); h = moveOnce(h, '2027-01-02|trash', 'b');
  const r = removeChore(h, 'trash'); assert.deepEqual(names(r, SAT), ['저녁 설거지:a', '분리수거:b']); assert.deepEqual(names(r, '2027-01-02'), ['저녁 설거지:a']); assert.deepEqual(r.moves, {});
  const m = removeMember(h, 'b'); assert.equal(tasksOn(m, SAT)[1].mark?.who, '첫째'); assert.ok(names(m, '2027-01-02').includes('분리수거:null')); assert.equal(m.members.length, 1); assert.equal(removeMember(h, 'a'), h);
});
test('입력 규칙', () => {
  const h = base(), ok = { name: '거실 정리', time: '10:00', min: 20, days: { 0: null } }; assert.equal(checkChore(h, ok), null);
  assert.match(checkChore(h, { ...ok, name: ' ' })!, /이름/); assert.match(checkChore(h, { ...ok, name: '분리수거' })!, /같은 이름/); assert.equal(checkChore(h, { ...ok, name: '분리수거' }, 'trash'), null);
  assert.match(checkChore(h, { ...ok, days: {} })!, /요일/); assert.match(checkChore(h, { ...ok, time: '' })!, /시각/); for (const min of [4, 301, 1.5, NaN]) assert.match(checkChore(h, { ...ok, min })!, /시간/);
  assert.equal(checkMember(h, '아빠'), null); assert.match(checkMember(h, '가'.repeat(11))!, /10자/);
  let f = h; for (let i = 0; i < 10; i++) f = addMember(f, `가족${i}`, `x${i}`); assert.match(checkMember(f, '새사람')!, /12개/); assert.equal(new Set(f.members.map(m => m.color)).size, 6);
});
test('같은 이름은 번호를 붙여 받는다', () => {
  const nm = (h: ChoreState) => h.members.map(m => m.name).join(); let h = addMember(addMember(base(), '아빠', 'c'), ' 아빠 ', 'd'); assert.equal(nm(h), '아빠,첫째,아빠 2,아빠 3');
  assert.equal(nm(renameMember(h, 'b', '아빠')), '아빠,아빠 4,아빠 2,아빠 3'); assert.equal(nm(renameMember(h, 'c', '아빠 2')), nm(h)); h = addMember(h, '가'.repeat(10), 'e'); assert.equal(freeName(h.members, '가'.repeat(10)), `${'가'.repeat(8)} 2`);
  assert.equal(guestName([]), '초대 1'); assert.equal(guestName([{ name: '초대 1' }, { name: '초대 3' }]), '초대 2');
});
test('12주 지난 기록만 정리', () => {
  let h = base('2026-01-01'); h = mark(h, tasksOn(h, '2026-09-02')[0], 'done'); h = mark(h, tasksOn(h, SAT)[0], 'done'); assert.equal(Object.keys(tidyChores(h, SAT).marks).length, 1); const c = tidyChores(h, SAT); assert.equal(tidyChores(c, SAT), c);
});
test('저장값 되살리기: 1단계 값은 집안일만 비고, 깨진 값은 버린다', () => {
  assert.deepEqual(restore({ v: 1, items: [], favs: [] }).chores, []); assert.deepEqual(restoreChores(JSON.parse(JSON.stringify(base()))), base()); assert.deepEqual(restore(JSON.parse(JSON.stringify(emptyHome()))), emptyHome());
  const h = restoreChores({ members: [{ id: 'a', name: '나' }, 3], me: 'zz', chores: [{ id: 'c', name: '일', slots: [{ d: 9 }, { d: 1, since: MON, who: 'zz' }] }, { id: 'd' }], marks: { x: 1, [`${MON}|c`]: { st: 'done', name: '일' } }, moves: 7 });
  assert.equal(h.me, 'a'); assert.deepEqual(h.chores[0].slots, [{ d: 1, who: null, since: MON }]); assert.equal(Object.keys(h.marks).length, 1);
});
test('이름으로 그림 고르기', () => { assert.deepEqual(['저녁 설거지', '저녁 준비', '빨래 개기', '빨래 돌리기', '강아지 산책'].map(picOf), ['dish', 'cook', 'fold', 'wash', 'etc']); });
