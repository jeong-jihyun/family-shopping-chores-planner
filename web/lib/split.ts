/* 다음 주 나누기 규칙(순수 함수). 앱은 제안만 하고, 정하는 것은 그룹이 한다. */
import { GUEST, tasksOn, type ChoreState, type Member, type Share, type Task } from './chores.ts';
import { addDays, dow, weekOf } from './day.ts';

export const WEIGHTS: [number, string][] = [[1, '보통'], [0.7, '조금 적게'], [0.4, '많이 적게'], [0, '쉬기']];
/** 정한 적이 없으면 보통. 아직 들어오지 않은 초대는 쉬는 것으로 본다 */
export const shareOf = (h: ChoreState, m: Member): Share => h.shares[m.id] ?? { w: GUEST.test(m.name) ? 0 : 1, off: [], no: [] };
export const setShare = <H extends ChoreState>(h: H, id: string, s: Share): H => ({ ...h, shares: { ...h.shares, [id]: s } });

export const nextWeek = (h: ChoreState, today: string) => weekOf(addDays(today, 7), h.weekStart);
export const planned = (h: ChoreState, today: string) => !!h.plan && (h.plan.every || nextWeek(h, today).includes(h.plan.week));
export type Pick = { t: Task; who: string | null; own: boolean };

/** 지금 정해진 담당 그대로 */
export const asIs = (h: ChoreState, today: string, mine: Record<string, string>): Pick[] => nextWeek(h, today).flatMap(d => tasksOn(h, d)).filter(t => !t.mark)
  .map(t => ({ t, who: mine[t.key] ?? (h.members.some(m => m.id === t.who) ? t.who : null), own: t.key in mine }));
/** 긴 일부터, (맡은 시간 + 이 일) ÷ 몫이 가장 작은 사람에게. 같은 날에 몰리면 조금 미룬다. 직접 정한 것(mine)은 그대로 둔다 */
export function suggest(h: ChoreState, today: string, mine: Record<string, string>): Pick[] {
  const all = asIs(h, today, mine), load: Record<string, number> = {}, day: Record<string, number> = {};
  const give = (p: Pick, id: string) => { load[id] = (load[id] ?? 0) + p.t.min; const k = `${id}|${p.t.date}`; day[k] = (day[k] ?? 0) + 1; };
  for (const p of all) if (p.own && p.who) give(p, p.who);
  for (const p of all.filter(x => !x.own).sort((a, b) => b.t.min - a.t.min || a.t.date.localeCompare(b.t.date) || a.t.name.localeCompare(b.t.name))) {
    let best: string | null = null, low = Infinity;
    for (const m of h.members) {
      const s = shareOf(h, m); if (!s.w || s.off.includes(dow(p.t.date)) || s.no.includes(p.t.chore)) continue;
      const cost = ((load[m.id] ?? 0) + p.t.min) / s.w + 12 * (day[`${m.id}|${p.t.date}`] ?? 0); if (cost < low) { low = cost; best = m.id; }
    }
    p.who = best; if (best) give(p, best);
  }
  return all;
}
/** 정한 담당을 넣는다. every가 거짓이면 다음 주에만, 참이면 요일별 담당 자체를 바꾼다. 이때 이번 주 담당은 바뀌지 않게 붙잡아 둔다 */
export function applyPlan<H extends ChoreState>(h: H, picks: Pick[], today: string, every: boolean): H {
  const week = nextWeek(h, today)[0], moves = { ...h.moves };
  if (!every) { for (const p of picks) moves[p.t.key] = p.who; return { ...h, moves, plan: { week, every } }; }
  for (const d of weekOf(today, h.weekStart)) for (const t of tasksOn(h, d)) if (!t.once && !t.mark && !(t.key in moves)) moves[t.key] = t.who;
  for (const p of picks) delete moves[p.t.key];
  const to = new Map(picks.map(p => [`${p.t.chore}|${dow(p.t.date)}`, p.who]));
  return { ...h, moves, plan: { week, every }, chores: h.chores.map(c => ({ ...c, slots: c.slots.map(s => (to.has(`${c.id}|${s.d}`) ? { ...s, who: to.get(`${c.id}|${s.d}`)! } : s)) })) };
}
export const hours = (m: number) => m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`;
