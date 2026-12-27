/* 집안일 규칙. 화면과 분리된 순수 함수라 tests/에서 그대로 시험한다. */
import { addDays, dayKey, dow, weekOf } from './day.ts';

export type Member = { id: string; name: string; color: number };
/** 요일마다 담당과 '언제부터'를 둔다. 오늘 새로 만든 일이 지난 요일에 '못 한 일'로 나오지 않게 */
export type Slot = { d: number; who: string | null; since: string };
export type Chore = { id: string; name: string; time: string; min: number; slots: Slot[] };
/** 끝냄·건너뜀 기록. 집안일이나 이름표를 지워도 기록은 남도록 이름을 함께 적어 둔다 */
export type Mark = { st: 'done' | 'skip'; by: string | null; who: string; name: string; min: number };
/** 그날 한 번만 하는 일. 룰렛으로 뽑은 일이 들어온다 */
export type Once = { id: string; date: string; name: string; who: string | null };
/** 나눌 때 쓰는 한 사람의 몫, 어려운 요일, 맡지 않을 일 */
export type Share = { w: number; off: number[]; no: string[] };
/** 마지막으로 나누기를 정한 주(첫날). every면 매주 이대로 */
export type Plan = { week: string; every: boolean };
/** 바꾸기 부탁. a는 부탁하는 사람의 일, b는 대신 할 일(없으면 부탁만). 이름은 알림에 쓰려고 함께 적어 둔다 */
export type Ask = { id: string; from: string; to: string; a: string; b: string | null; an: string; bn: string; why: string; at: number; st: 'wait' | 'ok' | 'no' };
export type ChoreState = { members: Member[]; me: string | null; chores: Chore[]; once: Once[]; marks: Record<string, Mark>; moves: Record<string, string | null>; shares: Record<string, Share>; plan: Plan | null; asks: Ask[]; weekStart: 0 | 6 };
export type Task = { key: string; date: string; chore: string; name: string; time: string; min: number; who: string | null; mark: Mark | null; once?: boolean };

export const MEMBER_MAX = 12, MEMBER_NAME_MAX = 10, CHORE_NAME_MAX = 20, CHORE_MAX = 40, KEEP_DAYS = 84;
export const emptyChores = (): ChoreState => ({ members: [], me: null, chores: [], once: [], marks: {}, moves: {}, shares: {}, plan: null, asks: [], weekStart: 0 });

export const PACK: { id: string; name: string; days: number[]; time: string; min: number }[] = [
  { id: 'cook', name: '저녁 준비', days: [0, 1, 2, 3, 4, 5, 6], time: '18:30', min: 40 },
  { id: 'dish', name: '저녁 설거지', days: [0, 1, 2, 3, 4, 5, 6], time: '19:30', min: 20 },
  { id: 'vac', name: '청소기 돌리기', days: [1, 3, 5], time: '17:00', min: 20 },
  { id: 'trash', name: '분리수거', days: [2, 5], time: '20:00', min: 15 },
  { id: 'wash', name: '빨래 돌리기', days: [1, 5], time: '10:00', min: 10 },
  { id: 'fold', name: '빨래 개기', days: [2, 6], time: '18:00', min: 20 },
  { id: 'bath', name: '화장실 청소', days: [6], time: '14:00', min: 30 },
  { id: 'plant', name: '화분 물 주기', days: [6], time: '11:00', min: 5 },
  { id: 'door', name: '현관 정리', days: [5], time: '11:00', min: 10 },
];
export const HOUSES: { name: string; pack: string[] }[] = [
  { name: '혼자 살아요', pack: ['dish', 'vac', 'trash', 'wash'] },
  { name: '둘이 살아요', pack: ['cook', 'dish', 'vac', 'trash', 'wash'] },
  { name: '아이와 살아요', pack: ['cook', 'dish', 'vac', 'trash', 'wash', 'fold', 'door'] },
  { name: '부모님과 살아요', pack: ['cook', 'dish', 'vac', 'trash', 'bath', 'plant'] },
];
const PIC: [RegExp, string][] = [[/설거지|그릇|식기|탕비실/, 'dish'], [/분리수거|쓰레기|재활용/, 'trash'], [/개기|다림|옷장|옷 정리/, 'fold'], [/빨래|세탁/, 'wash'], [/화장실|욕실|변기/, 'bath'], [/청소기|바닥|걸레/, 'vac'], [/화분|식물|물 주/, 'plant'], [/현관|신발|뒷정리/, 'door'], [/준비|요리|밥|식사|반찬|도시락|아침|점심|저녁/, 'cook']];
export const picOf = (name: string) => PIC.find(([r]) => r.test(name))?.[1] ?? 'etc';

export const keyOf = (date: string, chore: string) => `${date}|${chore}`;
export const memberOf = (h: ChoreState, id: string | null) => h.members.find(m => m.id === id) ?? null;

/** 그날의 집안일. 끝낸 뒤 집안일이 바뀌거나 지워져도 기록이 있으면 그날에 남는다 */
export function tasksOn(h: ChoreState, date: string): Task[] {
  const d = dow(date), out: Task[] = [], seen = new Set<string>();
  for (const c of h.chores) {
    const key = keyOf(date, c.id), mark = h.marks[key] ?? null, s = c.slots.find(x => x.d === d && x.since <= date);
    if (!s && !mark) continue; seen.add(key);
    out.push({ key, date, chore: c.id, name: mark?.name ?? c.name, time: c.time, min: mark?.min ?? c.min, who: mark?.st === 'done' ? mark.by : key in h.moves ? h.moves[key] : s?.who ?? null, mark });
  }
  for (const c of h.once) if (c.date === date) {
    const key = keyOf(date, c.id), mark = h.marks[key] ?? null; seen.add(key);
    out.push({ key, date, chore: c.id, name: c.name, time: '', min: 0, who: mark?.st === 'done' ? mark.by : key in h.moves ? h.moves[key] : c.who, mark, once: true });
  }
  for (const [key, mark] of Object.entries(h.marks)) if (key.startsWith(`${date}|`) && !seen.has(key)) out.push({ key, date, chore: key.slice(11), name: mark.name, time: '', min: mark.min, who: mark.by, mark });
  return out.sort((a, b) => Number(!!a.mark) - Number(!!b.mark) || a.time.localeCompare(b.time) || a.name.localeCompare(b.name));
}
/** 이번 주에 지나간, 내가 맡았거나 담당이 없는 못 끝낸 일. 지난주 것은 다시 묻지 않는다 */
export const missed = (h: ChoreState, today: string) =>
  weekOf(today, h.weekStart).filter(d => d < today).flatMap(d => tasksOn(h, d)).filter(t => !t.mark && (t.who === h.me || t.who === null));

const without = <T,>(o: Record<string, T>, key: string) => { const { [key]: _, ...rest } = o; return rest; };
export function mark<H extends ChoreState>(h: H, t: Task, st: Mark['st'], by: string | null = t.who ?? h.me): H {
  return { ...h, marks: { ...h.marks, [t.key]: { st, by, who: memberOf(h, by)?.name ?? '', name: t.name, min: t.min } } };
}
export const unmark = <H extends ChoreState>(h: H, key: string): H => ({ ...h, marks: without(h.marks, key) });
/** 이번 한 번만 담당 바꾸기 */
export const moveOnce = <H extends ChoreState>(h: H, key: string, who: string | null): H => ({ ...h, moves: { ...h.moves, [key]: who } });

export type Draft = { name: string; time: string; min: number; days: Record<number, string | null> };
export function checkChore(h: ChoreState, d: Draft, id?: string): string | null {
  const n = d.name.trim();
  if (!n) return '집안일 이름을 적어 주세요';
  if (n.length > CHORE_NAME_MAX) return `집안일 이름은 ${CHORE_NAME_MAX}자까지 적을 수 있어요`;
  if (h.chores.some(c => c.name === n && c.id !== id)) return '같은 이름의 집안일이 있어요';
  if (!Object.keys(d.days).length) return '요일을 하나 이상 골라 주세요';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.time)) return '시각을 정해 주세요';
  if (!Number.isInteger(d.min) || d.min < 5 || d.min > 300) return '걸리는 시간은 5분부터 300분까지예요';
  if (!id && h.chores.length >= CHORE_MAX) return `집안일은 ${CHORE_MAX}개까지 둘 수 있어요`;
  return null;
}
export const draftOf = (c: Chore): Draft => ({ name: c.name, time: c.time, min: c.min, days: Object.fromEntries(c.slots.map(s => [s.d, s.who])) });
export function saveChore<H extends ChoreState>(h: H, d: Draft, id: string, today: string): H {
  const old = h.chores.find(c => c.id === id);
  const slots = Object.entries(d.days).map(([k, who]): Slot => ({ d: Number(k), who, since: old?.slots.find(s => s.d === Number(k))?.since ?? today })).sort((a, b) => a.d - b.d);
  const c: Chore = { id, name: d.name.trim(), time: d.time, min: d.min, slots };
  // 담당을 고친 요일은 앞으로 남은 '이번만 바꾸기'보다 새 담당을 따른다
  const now = new Set(slots.filter(s => old?.slots.some(o => o.d === s.d && o.who !== s.who)).map(s => s.d)), stale = (k: string) => k.slice(11) === id && k.slice(0, 10) > today && now.has(dow(k.slice(0, 10)));
  return { ...h, chores: old ? h.chores.map(x => (x === old ? c : x)) : [...h.chores, c], moves: now.size ? Object.fromEntries(Object.entries(h.moves).filter(([k]) => !stale(k))) : h.moves };
}
export const removeChore = <H extends ChoreState>(h: H, id: string): H =>
  ({ ...h, chores: h.chores.filter(c => c.id !== id), moves: Object.fromEntries(Object.entries(h.moves).filter(([k]) => k.slice(11) !== id)) });

/** 룰렛으로 넣은 한 번짜리 일을 뺀다. 끝낸 기록이 있으면 함께 지운다 */
export const removeOnce = <H extends ChoreState>(h: H, t: Task): H => ({ ...h, once: h.once.filter(c => c.id !== t.chore), marks: without(h.marks, t.key), moves: without(h.moves, t.key) });

/** 같은 이름이 있으면 '엄마 2'처럼 번호를 붙인다. id는 이름을 바꾸는 본인 */
export function freeName(members: { id: string; name: string }[], name: string, id?: string): string {
  const n = name.trim(), has = (x: string) => members.some(m => m.name === x && m.id !== id); if (!has(n)) return n;
  for (let i = 2; ; i++) { const x = `${[...n].slice(0, MEMBER_NAME_MAX - 1 - `${i}`.length).join('').trimEnd()} ${i}`; if (!has(x)) return x; }
}
/** 초대받은 사람이 들어와 자기 이름을 적기 전까지 쓰는 이름 */
export const GUEST = /^초대 \d+$/;
export const guestName = (members: { name: string }[]) => { let i = 1; while (members.some(m => m.name === `초대 ${i}`)) i++; return `초대 ${i}`; };
export function checkMember(h: ChoreState, name: string, id?: string): string | null {
  const n = name.trim();
  if (!n) return '이름을 적어 주세요';
  if (n.length > MEMBER_NAME_MAX) return `이름은 ${MEMBER_NAME_MAX}자까지 적을 수 있어요`;
  if (!id && h.members.length >= MEMBER_MAX) return `이름표는 ${MEMBER_MAX}개까지 만들 수 있어요`;
  return null;
}
export function addMember<H extends ChoreState>(h: H, name: string, id: string): H {
  const used = (c: number) => h.members.filter(m => m.color === c).length, color = [0, 1, 2, 3, 4, 5].reduce((a, c) => (used(c) < used(a) ? c : a), 0);
  return { ...h, members: [...h.members, { id, name: freeName(h.members, name), color }], me: h.me ?? id };
}
export const renameMember = <H extends ChoreState>(h: H, id: string, name: string): H => ({ ...h, members: h.members.map(m => (m.id === id ? { ...m, name: freeName(h.members, name, id) } : m)) });
/** 이름표를 떼면 맡던 일은 '담당 없음'이 되고, 끝낸 기록은 이름과 함께 남는다 */
export const removeMember = <H extends ChoreState>(h: H, id: string): H => id === h.me ? h : ({ ...h, members: h.members.filter(m => m.id !== id), shares: without(h.shares, id),
  chores: h.chores.map(c => ({ ...c, slots: c.slots.map(s => (s.who === id ? { ...s, who: null } : s)) })), once: h.once.map(c => (c.who === id ? { ...c, who: null } : c)), moves: Object.fromEntries(Object.entries(h.moves).map(([k, w]) => [k, w === id ? null : w])) });

/** 12주가 지난 기록은 정리한다 */
export function tidyChores<H extends ChoreState>(h: H, today: string): H {
  const from = addDays(today, -KEEP_DAYS), old = (k: string) => k.slice(0, 10) < from, gone = addDays(today, -2);
  if (h.asks.some(x => dayKey(new Date(x.at)) < gone)) h = { ...h, asks: h.asks.filter(x => dayKey(new Date(x.at)) >= gone) };
  if (![...Object.keys(h.marks), ...Object.keys(h.moves), ...h.once.map(c => c.date)].some(old)) return h;
  const keep = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => !old(k)));
  return { ...h, once: h.once.filter(c => !old(c.date)), marks: keep(h.marks), moves: keep(h.moves) };
}
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';
const DATE = /^\d{4}-\d\d-\d\d$/, KEY = /^\d{4}-\d\d-\d\d\|.+/;
export function restoreChores(r: Record<string, unknown>): ChoreState {
  const e = emptyChores();
  const members = Array.isArray(r.members) ? r.members.flatMap((m): Member[] => obj(m) && str(m.id) && str(m.name) ? [{ id: m.id, name: m.name.slice(0, MEMBER_NAME_MAX), color: Number.isInteger(m.color) && Number(m.color) >= 0 && Number(m.color) < 6 ? Number(m.color) : 0 }] : []).slice(0, MEMBER_MAX) : [];
  const who = (x: unknown) => members.some(m => m.id === x) ? x as string : null;
  const chores = Array.isArray(r.chores) ? r.chores.flatMap((c): Chore[] => {
    if (!obj(c) || !str(c.id) || !str(c.name) || !Array.isArray(c.slots)) return [];
    const slots = c.slots.flatMap((s): Slot[] => obj(s) && Number.isInteger(s.d) && Number(s.d) >= 0 && Number(s.d) < 7 && typeof s.since === 'string' && DATE.test(s.since) ? [{ d: Number(s.d), who: who(s.who), since: s.since }] : []);
    return slots.length ? [{ id: c.id, name: c.name.slice(0, CHORE_NAME_MAX), time: str(c.time) && /^\d\d:\d\d$/.test(c.time) ? c.time : '19:00', min: Number.isInteger(c.min) && Number(c.min) > 0 ? Number(c.min) : 20, slots }] : [];
  }) : [];
  const once = Array.isArray(r.once) ? r.once.flatMap((c): Once[] => obj(c) && str(c.id) && str(c.name) && typeof c.date === 'string' && DATE.test(c.date) ? [{ id: c.id, date: c.date, name: c.name.slice(0, CHORE_NAME_MAX), who: who(c.who) }] : []) : [];
  const marks: ChoreState['marks'] = {}, moves: ChoreState['moves'] = {};
  if (obj(r.marks)) for (const [k, m] of Object.entries(r.marks)) if (KEY.test(k) && obj(m) && (m.st === 'done' || m.st === 'skip') && str(m.name)) marks[k] = { st: m.st, by: who(m.by), who: typeof m.who === 'string' ? m.who : '', name: m.name, min: Number(m.min) || 0 };
  if (obj(r.moves)) for (const [k, m] of Object.entries(r.moves)) if (KEY.test(k)) moves[k] = who(m);
  const shares: ChoreState['shares'] = {}, p = r.plan;
  if (obj(r.shares)) for (const [k, s] of Object.entries(r.shares)) if (who(k) && obj(s) && typeof s.w === 'number' && s.w >= 0 && s.w <= 1) shares[k] = { w: s.w, off: Array.isArray(s.off) ? s.off.filter((d): d is number => Number.isInteger(d) && d >= 0 && d < 7) : [], no: Array.isArray(s.no) ? s.no.filter(str) : [] };
  const plan = obj(p) && typeof p.week === 'string' && DATE.test(p.week) ? { week: p.week, every: p.every === true } : null;
  const asks = Array.isArray(r.asks) ? r.asks.flatMap((x): Ask[] => obj(x) && str(x.id) && who(x.from) && who(x.to) && typeof x.a === 'string' && KEY.test(x.a) && (x.b === null || (typeof x.b === 'string' && KEY.test(x.b))) && Number.isFinite(x.at) && (x.st === 'wait' || x.st === 'ok' || x.st === 'no')
    ? [{ id: x.id, from: x.from as string, to: x.to as string, a: x.a, b: x.b, an: String(x.an ?? '').slice(0, CHORE_NAME_MAX), bn: String(x.bn ?? '').slice(0, CHORE_NAME_MAX), why: String(x.why ?? '').slice(0, 60), at: Number(x.at), st: x.st }] : []) : [];
  return { ...e, members, me: who(r.me) ?? members[0]?.id ?? null, chores, once, marks, moves, shares, plan, asks, weekStart: r.weekStart === 6 ? 6 : 0 };
}
