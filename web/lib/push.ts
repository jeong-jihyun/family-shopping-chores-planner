/* 폰 알림의 말과 때(순수 함수). 서버의 app/api/push가 쓴다. 시각은 한국 시각 */
import { restoreChores, tasksOn } from './chores.ts';
import { addDays } from './day.ts';
import { jo } from './ko.ts';
export type Prefs = { req: boolean; task: boolean; mode: 'before' | 'morning'; hour: number; shop: boolean; quiet: boolean; q1: number; q2: number };
/** 할 일 알림은 하기 30분 전이 기본 (2026-12-27 사용자 선택) */
export const PREFS: Prefs = { req: true, task: true, mode: 'before', hour: 8, shop: true, quiet: true, q1: 22, q2: 7 };
export const hourText = (h: number) => `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시`;
export const isQuiet = (p: Prefs, h: number) => p.quiet && p.q1 !== p.q2 && (p.q1 < p.q2 ? h >= p.q1 && h < p.q2 : h >= p.q1 || h < p.q2);
export type Note = { title: string; body: string; url: string; tag: string };
type Phone = { endpoint: string; p256dh: string; auth: string };
export type Msg = Phone & { kind: 'ask' | 'answer' | 'shop' | 'test'; g: string | null; group: string | null; gk: string | null; ask: { id: string; an: string; bn: string; st: string } | null; who: string | null; names: string[] | null };
export type Group = { id: string; name: string; doc: Record<string, unknown>; members: unknown[]; subs: (Phone & { me: string; prefs: Partial<Prefs> })[] };
const to = (g: string | null, path = '/') => (g ? `${path}?g=${g}` : path);
export function noteOf(m: Msg): Note | null {
  if (m.kind === 'test') return { title: '알림이 잘 와요', body: '이렇게 알려 드릴게요', url: '/', tag: 'test' };
  if (m.kind === 'shop') { const n = m.names ?? []; if (!n.length) return null; return { title: `${m.group}, 새로 적은 물건`, body: n.length > 3 ? `${n.slice(0, 2).join(', ')} 외 ${n.length - 2}개` : n.join(', '), url: to(m.g, '/shopping'), tag: `shop-${m.g}` }; }
  const a = m.ask; if (!a) return null; const who = m.who ?? '함께 쓰는 사람', tag = `ask-${a.id}`, url = to(m.g);
  if (m.kind === 'ask') return { title: '바꾸기 부탁이 왔어요', body: a.bn ? `${jo(who, '이', '가')} ${jo(a.an, '과', '와')} ${jo(a.bn, '을', '를')} 바꾸고 싶어 해요` : `${jo(who, '이', '가')} ${jo(a.an, '을', '를')} 부탁했어요`, url, tag };
  return a.st === 'ok' ? { title: a.bn ? '담당을 바꿨어요' : '부탁을 들어줬어요', body: `${jo(a.an, '은', '는')} ${jo(who, '이', '가')} 맡아요${a.bn ? `. 나는 ${jo(a.bn, '을', '를')} 맡아요` : ''}`, url, tag } : { title: '이번엔 어렵대요', body: `${jo(a.an, '은', '는')} 그대로 내 담당이에요`, url, tag };
}
export type Alarm = Phone & { k: string; note: Note };
const p2 = (n: number) => String(n).padStart(2, '0');
/** 지금 보낼 할 일 알림. 같은 k는 서버가 한 번만 보낸다. 5분마다 부른다 */
export function alarms(groups: Group[], nowMs: number): Alarm[] {
  const n = new Date(nowMs + 9 * 3_600_000), today = `${n.getUTCFullYear()}-${p2(n.getUTCMonth() + 1)}-${p2(n.getUTCDate())}`, min = n.getUTCHours() * 60 + n.getUTCMinutes(), out: Alarm[] = [];
  for (const g of groups) {
    const h = restoreChores({ ...g.doc, members: g.members }), days = [today, addDays(today, 1)].map(d => tasksOn(h, d));
    for (const s of g.subs) {
      const p = { ...PREFS, ...s.prefs }, mine = days.map(d => d.filter(t => t.who === s.me && !t.mark)), base = { endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth }; if (!p.task) continue;
      if (p.mode === 'morning') {
        if (n.getUTCHours() === p.hour && mine[0].length) out.push({ ...base, k: `${today}|am|${g.id}`, note: { title: `오늘 할 일 ${mine[0].length}개`, body: mine[0].map(t => (t.time ? `${t.name} ${t.time}` : t.name)).join(', '), url: to(g.id), tag: `day-${g.id}` } });
      } else if (!isQuiet(p, n.getUTCHours())) mine.forEach((list, i) => list.forEach(t => {
        if (!t.time) return; const left = Number(t.time.slice(0, 2)) * 60 + Number(t.time.slice(3)) + i * 1440 - min;
        if (left > 0 && left <= 30) out.push({ ...base, k: `${t.key}|${g.id}`, note: { title: `곧 할 일: ${t.name}`, body: `${t.time}, 약 ${t.min}분`, url: to(g.id), tag: t.key } });
      }));
    }
  }
  return out;
}
