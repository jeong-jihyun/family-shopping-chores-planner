/* 여러 폰에서 함께 고칠 때 합치는 규칙(순수 함수).
   '내가 바꾸기 전(from) → 바꾼 뒤(to)'의 차이만 지금 것(cur)에 얹는다. 그래서 다른 사람이 그사이 바꾼 것이 지워지지 않는다.
   되돌리기도 같은 방법으로 from과 to를 바꿔 넣는다. */
import type { Home } from './shopping.ts';
export type Doc = Pick<Home, 'items' | 'favs' | 'bought' | 'chores' | 'once' | 'marks' | 'moves' | 'shares' | 'plan' | 'asks' | 'weekStart'>;
export const docOf = ({ items, favs, bought, chores, once, marks, moves, shares, plan, asks, weekStart }: Doc): Doc => ({ items, favs, bought, chores, once: once ?? [], marks, moves, shares: shares ?? {}, plan: plan ?? null, asks: asks ?? [], weekStart });
export const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>, k = Object.keys(x);
  return k.length === Object.keys(y).length && k.every(i => i in y && same(x[i], y[i]));
};
type Row = Record<string, unknown>;
function rows<T extends object>(cur: T[], from: T[], to: T[], id: (x: T) => string, head: boolean, join?: (cur: T, from: T, to: T) => T): T[] {
  const F = new Map(from.map(x => [id(x), x])), O = new Map(to.map(x => [id(x), x])), C = new Set(cur.map(id));
  const kept = cur.flatMap(x => {
    const f = F.get(id(x)), t = O.get(id(x));
    if (f && !t) return [];
    if (!f || !t || f === t) return [x];
    if (join) return [join(x, f, t)];
    const out = { ...x } as Row; for (const k of Object.keys(t) as (keyof T & string)[]) if (!same(f[k], t[k])) out[k] = t[k];
    return [out as T];
  });
  const added = to.filter(x => !F.has(id(x)) && !C.has(id(x)));
  return head ? [...added, ...kept] : [...kept, ...added];
}
function keys<T>(cur: Record<string, T>, from: Record<string, T>, to: Record<string, T>): Record<string, T> {
  const out = { ...cur };
  for (const k of Object.keys(from)) if (!(k in to)) delete out[k];
  for (const k of Object.keys(to)) if (!(k in from) || !same(from[k], to[k])) out[k] = to[k];
  return out;
}
export function patch(cur: Doc, from: Doc, to: Doc): Doc {
  if (same(from, to)) return cur;
  const favs = same(cur.favs, from.favs) ? to.favs : [...cur.favs.filter(f => to.favs.includes(f) || !from.favs.includes(f)), ...to.favs.filter(f => !from.favs.includes(f) && !cur.favs.includes(f))];
  return {
    items: rows(cur.items, from.items, to.items, x => x.id, true), chores: rows(cur.chores, from.chores, to.chores, x => x.id, false), favs,
    // 예전에 저장한 값에는 한 번짜리 일, 나누기, 부탁이 없다
    once: rows(cur.once ?? [], from.once ?? [], to.once ?? [], x => x.id, false),
    asks: rows(cur.asks ?? [], from.asks ?? [], to.asks ?? [], x => x.id, false),
    // 산 횟수는 덮어쓰지 않고 늘고 준 만큼만 더한다
    bought: rows(cur.bought, from.bought, to.bought, x => x.name, true, (c, f, t) => ({ ...c, corner: f.corner === t.corner ? c.corner : t.corner, n: Math.max(1, c.n + t.n - f.n) })).sort((a, b) => b.n - a.n).slice(0, 200),
    marks: keys(cur.marks, from.marks, to.marks), moves: keys(cur.moves, from.moves, to.moves), shares: keys(cur.shares ?? {}, from.shares ?? {}, to.shares ?? {}), plan: same(from.plan ?? null, to.plan ?? null) ? cur.plan ?? null : to.plan ?? null, weekStart: from.weekStart === to.weekStart ? cur.weekStart : to.weekStart,
  };
}
