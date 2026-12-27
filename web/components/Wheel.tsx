'use client';
import type { Member } from '@/lib/chores';

/** 이름표 색마다 [안쪽, 바깥쪽, 이름표] */
export const TINT = [['#A9BCFF', '#7C98FF', '#4163EA'], ['#FFC0B7', '#FF9A8C', '#C94A36'], ['#D3C4FF', '#B39BFB', '#8257CC'], ['#FFE49A', '#F9CF5B', '#8F6700'], ['#FFC9E2', '#F79CC8', '#B83A7E'], ['#EBCDBF', '#D3AB99', '#7D5647']];
const at = (deg: number, r: number) => { const t = (deg * Math.PI) / 180; return [r * Math.sin(t), -r * Math.cos(t)].map(x => x.toFixed(2)); };
export const cut = (s: string, n: number) => { const c = [...s]; return c.length > n ? `${c.slice(0, n - 1).join('')}…` : s; };

/** 원판. 돌 때 이름은 반대로 돌려서 늘 똑바로 읽힌다 */
export default function Wheel({ on, rot, win }: { on: Member[]; rot: number; win: number | null }) {
  const n = on.length, A = 360 / Math.max(n, 1), [r, m, f, max] = n <= 4 ? [86, 18, 17, 6] : n <= 7 ? [96, 15, 14, 5] : [104, 12, 12, 4];
  const dim = (i: number) => (win !== null && win !== i ? 'dim' : '');
  return (
    <div className="wheel"><svg viewBox="-170 -186 340 356" role="img" aria-label={n ? `${on.map(x => x.name).join(', ')} 룰렛` : '빈 룰렛'}>
      <defs>
        {TINT.map(([a, b], i) => <radialGradient key={i} id={`rw${i}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="140"><stop offset=".25" stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient>)}
        <filter id="rws" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#2A3F8F" floodOpacity=".2" /></filter>
      </defs>
      <circle r="158" fill="#fff" filter="url(#rws)" /><circle r="157" fill="none" stroke="#DCE4FA" strokeWidth="2" />
      {Array.from({ length: 24 }, (_, i) => { const [x, y] = at(i * 15, 149); return <circle key={i} cx={x} cy={y} r="2.6" fill={i % 2 ? '#FFB3A7' : '#A9BCFF'} />; })}
      <g className="sp" style={{ transform: `rotate(${rot}deg)` }}>
        {n < 2 && <circle r="140" fill={n ? `url(#rw${on[0].color})` : '#E6ECFB'} />}
        {n > 1 && on.map((p, i) => <path key={p.id} className={dim(i)} d={`M0 0 ${at((i - 0.5) * A, 140)}A140 140 0 0 1 ${at((i + 0.5) * A, 140)}z`} fill={`url(#rw${p.color})`} stroke="#fff" strokeWidth={n > 7 ? 3 : 5} strokeLinejoin="round" />)}
        {on.map((p, i) => { const [x, y] = at(i * A, r); return (
          <g key={p.id} className={`nm1 ${dim(i)}`} transform={`translate(${x} ${y})`}><g className="up" style={{ transform: `rotate(${-rot}deg)` }}>
            <circle cy={-f * 0.6} r={m + 3.5} fill="#fff" /><circle cy={-f * 0.6} r={m} fill={TINT[p.color][2]} /><text y={-f * 0.6 + m * 0.36} textAnchor="middle" fontSize={m} fontWeight="800" fill="#fff">{[...p.name][0]}</text>
            <text y={m + 3.5 + f * 0.4} textAnchor="middle" fontSize={f} fontWeight="800" fill="#1F2746">{cut(p.name, max)}</text>
          </g></g>); })}
      </g>
      <circle r={n > 7 ? 28 : 34} fill="#fff" /><g transform={n > 7 ? 'scale(.8)' : undefined}><circle cy="2" r="26" fill="#E0A92B" /><circle r="26" fill="#FFD45E" /><path d="M-15-12q5-8 14-8" stroke="#FFF0B8" strokeWidth="4" strokeLinecap="round" fill="none" /><circle cx="-8" cy="-3" r="3" fill="#6B4A00" /><circle cx="8" cy="-3" r="3" fill="#6B4A00" /><path d="M-10 6q10 11 20 0" fill="none" stroke="#6B4A00" strokeWidth="3.4" strokeLinecap="round" /></g>
      <path d="M0-128C-7-142-20-150-20-164a20 20 0 0 1 40 0c0 14-13 22-20 36z" fill="#FF8A7A" stroke="#fff" strokeWidth="2.5" /><circle cy="-164" r="8" fill="#fff" />
    </svg></div>
  );
}
