'use client';
import type { Member, Task } from '@/lib/chores';
import { dateNum, dayLabel, DAYS, dow } from '@/lib/day';
import { Mag } from './ui';

/** 사람 × 요일 표. days[i]는 week[i]의 일들 */
export default function WeekGrid({ week, days, members, sel, today, onPick }: { week: string[]; days: Task[][]; members: Member[]; sel: string; today: string; onPick: (d: string) => void }) {
  const ids = new Set(members.map(m => m.id)), none = (t: Task) => !t.who || !ids.has(t.who), loose = days.some(ts => ts.some(none));
  return <div className="wk">
    <span />{week.map(d => <button type="button" key={d} className={`dh${d === sel ? ' sel' : ''}${d === today ? ' now' : ''}`} aria-label={dayLabel(d)} aria-pressed={d === sel} onClick={() => onPick(d)}>{DAYS[dow(d)]}<small>{dateNum(d)}</small></button>)}
    {[...members, ...(loose ? [null] : [])].map(m => [
      <span key={`${m?.id}-h`} title={m?.name ?? '담당 없음'}><Mag m={m} /></span>,
      ...week.map((d, i) => { const ts = days[i].filter(t => m ? t.who === m.id : none(t)); return (
        <button type="button" key={`${m?.id}-${d}`} className={`cell ${m ? `m${m.color}` : 'mx'}${d === sel ? ' sel' : ''}`} aria-label={`${m?.name ?? '담당 없음'} ${dayLabel(d)} ${ts.length}개`} onClick={() => onPick(d)}>{ts.map(t => <span key={t.key} className={`nt${t.mark ? ' d' : ''}`}><em>{t.name}</em></span>)}</button>); }),
    ])}
  </div>;
}
