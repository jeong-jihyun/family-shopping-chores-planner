/* 바꾸기 부탁 규칙. 상대가 받아야만 담당이 바뀐다 */
import { addDays } from './day.ts';
import { memberOf, moveOnce, tasksOn, type Ask, type ChoreState, type Task } from './chores.ts';
export const WHY_MAX = 60, ASK_HOURS = 24;
export const taskOf = (h: ChoreState, key: string): Task | null => tasksOn(h, key.slice(0, 10)).find(t => t.key === key) ?? null;
/** 아직 답할 수 있는 부탁인지. 그사이 끝냈거나 담당이 바뀐 일이면 저절로 사라진다 */
export function live(h: ChoreState, x: Ask, today: string, now: number): boolean {
  if (x.st !== 'wait' || now - x.at >= ASK_HOURS * 3_600_000 || !memberOf(h, x.from) || !memberOf(h, x.to)) return false;
  const ok = (key: string, who: string) => { const t = taskOf(h, key); return key.slice(0, 10) >= today && !!t && !t.mark && t.who === who; };
  return ok(x.a, x.from) && (x.b === null || ok(x.b, x.to));
}
export const inbox = (h: ChoreState, today: string, now: number) => h.asks.filter(x => x.to === h.me && live(h, x, today, now));
export const sent = (h: ChoreState, today: string, now: number) => h.asks.filter(x => x.from === h.me && live(h, x, today, now));
/** 답이 온 내 부탁. 확인을 누르면 지운다 */
export const answered = (h: ChoreState) => h.asks.filter(x => x.from === h.me && x.st !== 'wait');
export const askOn = (h: ChoreState, key: string, today: string, now: number) => h.asks.find(x => (x.a === key || x.b === key) && live(h, x, today, now)) ?? null;
/** 앞으로 7일 동안 그 사람이 맡은 일. 이미 부탁이 걸린 일은 뺀다 */
export const choices = (h: ChoreState, who: string, today: string, now: number): Task[] =>
  Array.from({ length: 7 }, (_, i) => addDays(today, i)).flatMap(d => tasksOn(h, d)).filter(t => t.who === who && !t.mark && !askOn(h, t.key, today, now));
export const sendAsk = <H extends ChoreState>(h: H, a: Task, b: Task | null, to: string, why: string, id: string, now: number): H =>
  ({ ...h, asks: [...h.asks, { id, from: h.me!, to, a: a.key, b: b?.key ?? null, an: a.name, bn: b?.name ?? '', why: why.trim().slice(0, WHY_MAX), at: now, st: 'wait' }] });
export function answerAsk<H extends ChoreState>(h: H, id: string, ok: boolean, today: string, now: number): H {
  const x = h.asks.find(a => a.id === id); if (!x || !live(h, x, today, now)) return h;
  const out: H = { ...h, asks: h.asks.map(a => (a === x ? { ...a, st: ok ? 'ok' : 'no' } : a)) }; if (!ok) return out;
  const one = moveOnce(out, x.a, x.to); return x.b ? moveOnce(one, x.b, x.from) : one;
}
export const dropAsk = <H extends ChoreState>(h: H, id: string): H => ({ ...h, asks: h.asks.filter(x => x.id !== id) });
