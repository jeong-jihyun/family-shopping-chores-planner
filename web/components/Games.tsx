'use client';
import type { Member } from '@/lib/chores';
import { GAMES, ROWS, walk, type Deck, type Game, type LadderMap } from '@/lib/games';
import { Mag } from './ui';
import { cut, TINT } from './Wheel';

const Smile = () => <><circle cy="2" r="26" fill="#E0A92B" /><circle r="26" fill="#FFD45E" /><path d="M-15-12q5-8 14-8" stroke="#FFF0B8" strokeWidth="4" strokeLinecap="round" fill="none" /><circle cx="-8" cy="-3" r="3" fill="#6B4A00" /><circle cx="8" cy="-3" r="3" fill="#6B4A00" /><path d="M-10 6q10 11 20 0" fill="none" stroke="#6B4A00" strokeWidth="3.4" strokeLinecap="round" /></>;
const PICS: Record<Game, React.ReactNode> = {
  wheel: <><circle cx="24" cy="24" r="17" fill="#fff" /><path d="M24 24V9a15 15 0 0 1 13 22.5z" fill="#A9BCFF" /><path d="M24 24l13 7.5a15 15 0 0 1-26 0z" fill="#FFC0B7" /><path d="M24 24 11 31.5A15 15 0 0 1 24 9z" fill="#FFE49A" /><circle cx="24" cy="24" r="4.5" fill="#fff" /><path d="M24 14l-4-8h8z" fill="#FF8A7A" /></>,
  ladder: <g strokeWidth="4" strokeLinecap="round" fill="none"><path d="M12 9v30M36 9v30" stroke="#7C98FF" /><path d="M24 9v30" stroke="#B39BFB" /><path d="M12 17h12M24 25h12M12 33h12" stroke="#FF9A8C" /></g>,
  card: <><rect x="8" y="12" width="20" height="28" rx="4" fill="#B39BFB" transform="rotate(-10 18 26)" /><rect x="20" y="10" width="20" height="28" rx="4" fill="#fff" stroke="#7C98FF" strokeWidth="2.5" transform="rotate(8 30 24)" /><path d="m31 17 2 4.5 4.8.5-3.6 3.2 1 4.8-4.2-2.5-4.2 2.5 1-4.8-3.6-3.2 4.8-.5z" fill="#F6C445" /></>,
  caps: <><path d="M10 24a14 14 0 0 1 28 0z" fill="#fff" stroke="#A9BCFF" strokeWidth="2.5" /><circle cx="19" cy="19" r="4" fill="#FF9A8C" /><circle cx="28" cy="18" r="4" fill="#7C98FF" /><path d="M8 24h32l-3 15q-.5 2-2.5 2h-21q-2 0-2.5-2z" fill="#FF8A7A" /><circle cx="24" cy="32" r="5" fill="#FFE49A" /></>,
};
export const GameTabs = ({ game, disabled, onPick }: { game: Game; disabled: boolean; onPick: (g: Game) => void }) => <div className="gt" role="group" aria-label="뽑는 방법">{(Object.keys(GAMES) as Game[]).map(g => <button type="button" key={g} aria-pressed={g === game} disabled={disabled} onClick={() => onPick(g)}><svg viewBox="0 0 48 48" aria-hidden="true">{PICS[g]}</svg>{GAMES[g][0]}</button>)}</div>;

/** 사다리. 시작하기 전에는 가로줄을 가려 두고, 끝나야 당첨 칸을 보여 준다 */
export function Ladder({ on, map, win, done }: { on: Member[]; map: LadderMap | null; win: number | null; done: boolean }) {
  const n = on.length, W = 340, T = 64, H = 250, gap = Math.min(76, (W - 44) / Math.max(n - 1, 1)), x0 = (W - gap * (n - 1)) / 2, X = (i: number) => x0 + gap * i, Y = (k: number) => T + 20 + ((H - 40) * (k + 0.5)) / ROWS, r = Math.min(19, gap * 0.42), bw = Math.min(62, gap - 5);
  const path = (i: number) => { const w = walk(map!.rungs, i); return `M${X(i)} ${T}${w.slice(1).map((c, k) => (c !== w[k] ? `V${Y(k)}H${X(c)}` : '')).join('')}V${T + H}`; };
  const rail = { stroke: '#D5DEF6', strokeWidth: 7, strokeLinecap: 'round' as const }, order = on.map((_, i) => i).sort((a, b) => Number(a === win) - Number(b === win));
  return <div className="lad"><svg viewBox={`0 0 ${W} 372`} role="img" aria-label={`${on.map(m => m.name).join(', ')} 사다리`}>
    {on.map((m, i) => <path key={m.id} d={`M${X(i)} ${T}V${T + H}`} {...rail} />)}
    {map ? <>{map.rungs.map(([k, i]) => <path key={`${k}-${i}`} d={`M${X(i)} ${Y(k)}H${X(i + 1)}`} {...rail} />)}{order.map(i => { const hit = done && i === win; return <path key={on[i].id} className={`ln${done ? ` on${hit ? '' : ' dim'}` : ''}`} pathLength={1} d={path(i)} stroke={TINT[on[i].color][hit ? 2 : 1]} strokeWidth={hit ? 8 : 5} fill="none" strokeLinecap="round" strokeLinejoin="round" />; })}</>
      : <><rect x="8" y={T + 22} width={W - 16} height={H - 44} rx="20" fill="#fff" stroke="#DCE4FA" strokeWidth="2" /><g transform={`translate(${W / 2} ${T + H / 2 - 14})`}><Smile /></g><text x={W / 2} y={T + H / 2 + 42} textAnchor="middle" fontSize="15" fontWeight="700" fill="#5B6483">시작하면 사다리가 보여요</text></>}
    {on.map((m, i) => <g key={m.id} className={done && i !== win ? 'dim' : ''}><circle cx={X(i)} cy={T - 22} r={r + 3} fill="#fff" /><circle cx={X(i)} cy={T - 22} r={r} fill={TINT[m.color][2]} /><text x={X(i)} y={T - 22 + r * 0.36} textAnchor="middle" fontSize={r} fontWeight="800" fill="#fff">{[...m.name][0]}</text>{gap > 40 && <text x={X(i)} y="14" textAnchor="middle" fontSize="13" fontWeight="750" fill="#1F2746">{cut(m.name, gap > 60 ? 5 : 3)}</text>}</g>)}
    {on.map((m, i) => { const hit = done && map?.end === i, wide = bw > 28; return <g key={m.id}><rect x={X(i) - bw / 2} y={T + H + 8} width={bw} height="36" rx={Math.min(12, bw / 3)} fill={hit ? '#FFD45E' : done ? '#EEF1FA' : '#fff'} stroke={hit ? '#E0A92B' : '#DCE4FA'} strokeWidth="2" /><text x={X(i)} y={T + H + 31} textAnchor="middle" fontSize={bw > 36 ? 14 : wide ? 12 : 11} fontWeight="800" fill={hit ? '#6B4A00' : '#5B6483'}>{!done ? '?' : hit ? (wide ? '당첨' : '★') : wide ? '통과' : ''}</text></g>; })}
  </svg></div>;
}

/** 카드. 차례인 사람이 한 장씩 고른다 */
export function Cards({ on, deck, done, onFlip }: { on: Member[]; deck: Deck | null; done: boolean; onFlip: (i: number) => void }) {
  const n = on.length, over = !!deck && deck.who[deck.hit] !== null;
  return <div className={`cds k${n <= 4 ? 2 : n <= 9 ? 3 : 4}`}>{on.map((m, i) => { const w = deck?.who[i] ?? null, p = w === null ? null : on[w], hit = deck?.hit === i; return (
    <button type="button" key={m.id} className={`cd2${p ? ' op' : ''}${done && !hit ? ' dim' : ''}`} disabled={!deck || !!p || over} aria-label={p ? `${p.name}, ${hit ? '당첨' : '통과'}` : `${i + 1}번 카드`} onClick={() => onFlip(i)}><span className="in2">
      <span className="bk4"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="19" fill="#fff" opacity=".28" /><path d="m30 17 4 8.7 9.5 1-7.1 6.4 2 9.4-8.4-4.8-8.4 4.8 2-9.4-7.1-6.4 9.5-1z" fill="#fff" /></svg></span>
      <span className={`ft${p && hit ? ' hit' : ''}`}>{p && <><Mag m={p} /><b>{hit ? '당첨' : '통과'}</b><small>{p.name}</small></>}</span>
    </span></button>); })}</div>;
}

const Capsule = ({ m, x, y, r, a, fall }: { m: Member; x: number; y: number; r: number; a: number; fall?: boolean }) => { const [c0, c1, c2] = TINT[m.color]; return <g transform={`translate(${x} ${y})`}><g className={fall ? 'fall' : undefined}><g transform={`rotate(${a})`}><path d={`M${-r} 0a${r} ${r} 0 0 1 ${2 * r} 0z`} fill="#fff" /><path d={`M${-r} 0a${r} ${r} 0 0 0 ${2 * r} 0z`} fill={c1} /><path d={`M${-r} 0h${2 * r}`} stroke={c2} strokeOpacity=".35" strokeWidth="2.5" /><path d={`M${-r * 0.62} ${-r * 0.3}q${r * 0.15} ${-r * 0.4} ${r * 0.5} ${-r * 0.45}`} stroke={c0} strokeWidth="3.5" strokeLinecap="round" fill="none" /></g><circle r={r * 0.46} fill="#fff" /><text y={r * 0.19} textAnchor="middle" fontSize={r * 0.56} fontWeight="800" fill={c2}>{[...m.name][0]}</text></g></g>; };
/** 캡슐 기계. out은 나온 사람 */
export function Machine({ on, busy, out }: { on: Member[]; busy: boolean; out: number | null }) {
  const n = on.length, r = n <= 4 ? 33 : n <= 7 ? 28 : 20, per = n <= 4 ? 3 : n <= 7 ? 4 : 5, inn = on.filter((_, i) => i !== out);
  return <div className="mc"><svg viewBox="0 0 340 396" role="img" aria-label={`${on.map(m => m.name).join(', ')} 캡슐 뽑기 기계`}>
    <ellipse cx="170" cy="386" rx="126" ry="9" fill="#2A3F8F" opacity=".13" /><rect x="60" y="22" width="220" height="24" rx="12" fill="#FF8A7A" /><rect x="142" y="4" width="56" height="26" rx="13" fill="#FFB3A7" /><path d="M50 204V116q0-72 76-72h88q76 0 76 72v88z" fill="#EAF1FF" stroke="#fff" strokeWidth="7" />
    <g className={busy && out === null ? 'jig' : undefined}>{inn.map((m, i) => { const row = Math.floor(i / per), c = Math.min(per, inn.length - row * per); return <Capsule key={m.id} m={m} x={170 + ((i % per) - (c - 1) / 2) * r * 2.06 + (row % 2 ? r * 0.35 : 0)} y={200 - r - row * r * 1.72} r={r} a={((i * 47) % 80) - 40} />; })}</g>
    <path d="M70 190v-66q0-50 44-58" stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none" opacity=".85" /><path d="M36 204h268l-12 160q-1 18-19 18H67q-18 0-19-18z" fill="#FF8A7A" /><path d="M262 204h42l-12 160q-1 18-19 18h-26q14-4 15-20z" fill="#F0705F" /><rect x="28" y="194" width="284" height="24" rx="12" fill="#FFB3A7" />
    <circle cx="116" cy="284" r="42" fill="#fff" /><g className={`knob${busy ? ' go' : ''}`}><circle cx="116" cy="284" r="33" fill="#FFE49A" /><rect x="78" y="274" width="76" height="20" rx="10" fill="#F6C445" /></g><circle cx="116" cy="284" r="7" fill="#fff" /><path d="M190 246h78q10 0 10 10v98q0 12-12 12h-74q-12 0-12-12v-98q0-10 10-10z" fill="#B9483A" />
    {out !== null && <Capsule m={on[out]} x={229} y={326} r={34} a={-14} fall />}
  </svg></div>;
}
