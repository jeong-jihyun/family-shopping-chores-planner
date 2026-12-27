/* 뽑기 게임 규칙(순수 함수). 룰렛·사다리·캡슐은 뽑힐 사람을 먼저 고르게 정하고 그림을 맞춘다. 카드는 당첨 자리를 먼저 숨겨 두고 사람이 고른다. */
import { pickOne } from './roulette.ts';

export type Game = 'wheel' | 'ladder' | 'card' | 'caps';
/** 게임: [이름, 시작 버튼] */
export const GAMES: Record<Game, [string, string]> = { wheel: ['룰렛', '돌리기'], ladder: ['사다리', '사다리 타기'], card: ['카드', '카드 섞기'], caps: ['캡슐', '손잡이 돌리기'] };

export const ROWS = 11;
/** 가로줄 [몇째 줄, 왼쪽 세로줄]. end는 뽑힌 사람이 닿는 칸 */
export type LadderMap = { rungs: [number, number][]; end: number };
/** k째 줄에서 c 세로줄에 있던 사람이 옮겨 가는 세로줄 */
const step = (r: LadderMap['rungs'], k: number, c: number) => r.some(q => q[0] === k && q[1] === c) ? c + 1 : r.some(q => q[0] === k && q[1] === c - 1) ? c - 1 : c;
/** i번 사람이 줄마다 있는 세로줄. 마지막 값이 도착한 칸 */
export const walk = (r: LadderMap['rungs'], i: number) => { const out = [i]; for (let k = 0; k < ROWS; k++) out.push(step(r, k, out[k])); return out; };
/** 가로줄을 무작위로 놓는다. 한 줄에 두 가로줄이 맞닿지 않고, 모든 사이에 하나는 있다 */
export function ladder(n: number, win: number, rnd = pickOne): LadderMap {
  for (;;) {
    const r: LadderMap['rungs'] = [];
    for (let k = 0; k < ROWS; k++) for (let i = 0; i < n - 1; i++) if (rnd(100) < 46 && !r.some(q => q[0] === k && q[1] === i - 1)) r.push([k, i]);
    if (Array.from({ length: n - 1 }, (_, i) => r.some(q => q[1] === i)).every(Boolean)) return { rungs: r, end: walk(r, win)[ROWS] };
  }
}

/** 카드: hit은 당첨 자리, who는 그 자리를 고른 사람, by는 지금까지 고른 수(다음 차례) */
export type Deck = { hit: number; who: (number | null)[]; by: number };
export const deal = (n: number, rnd = pickOne): Deck => ({ hit: rnd(n), who: Array(n).fill(null), by: 0 });
export const winnerOf = (d: Deck) => d.who[d.hit];
/** 차례인 사람이 i번 카드를 뒤집는다. 당첨만 남으면 마지막 사람이 그것을 갖는다 */
export function flip(d: Deck, i: number): Deck {
  if (d.who[i] !== null || winnerOf(d) !== null) return d;
  const who = d.who.map((w, k) => (k === i ? d.by : w)), by = d.by + 1; if (i !== d.hit && by === who.length - 1) who[d.hit] = by; return { ...d, who, by };
}
/** 남은 카드를 남은 사람에게 고르게 섞어 한꺼번에 뒤집는다 */
export function flipAll(d: Deck, rnd = pickOne): Deck {
  const left = d.who.flatMap((w, i) => (w === null ? [i] : [])); for (let i = left.length - 1; i > 0; i--) { const j = rnd(i + 1); [left[i], left[j]] = [left[j], left[i]]; }
  const who = [...d.who]; left.forEach((c, k) => { who[c] = d.by + k; }); return { ...d, who, by: who.length };
}
