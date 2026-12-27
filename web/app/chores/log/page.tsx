'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Icon, Mag, Pic } from '@/components/ui';
import { KEEP_DAYS, memberOf, picOf, tasksOn } from '@/lib/chores';
import { addDays, dayLabel, shortDate, weekOf } from '@/lib/day';
import { useHome, useReady, useToday } from '@/lib/store';

export default function Log() {
  const home = useHome(), ready = useReady(), today = useToday(), [back, setBack] = useState(0);
  if (!ready || !today) return null;
  const week = weekOf(addDays(today, -7 * back), home.weekStart), days = [...week].reverse().map(d => ({ d, ts: tasksOn(home, d).filter(t => t.mark?.st === 'done') })).filter(x => x.ts.length), n = days.reduce((a, x) => a + x.ts.length, 0);
  return (
    <div className="nar">
      <div className="top"><Link className="back" href="/chores" aria-label="요일판으로"><Icon n="back" /></Link><div className="grow"><h1>끝낸 기록</h1><p className="sub">{n ? `함께 ${n}개를 끝냈어요` : '아직 끝낸 일이 없어요'}</p></div></div>
      <div className="row sp"><button type="button" className="btn s m" disabled={(back + 1) * 7 >= KEEP_DAYS} onClick={() => setBack(back + 1)}>지난주</button><b>{shortDate(week[0])}~{shortDate(week[6])}</b><button type="button" className="btn s m" disabled={!back} onClick={() => setBack(back - 1)}>다음 주</button></div>
      {days.map(({ d, ts }) => <section key={d}><div className="hd"><h2>{dayLabel(d)}</h2><span className="sub">{ts.length}개</span></div><div className="panel">{ts.map(t => { const m = memberOf(home, t.who); return <div className="li" key={t.key}><Pic k={picOf(t.name)} /><b className="grow">{t.name}</b><span className="own"><Mag m={m} size="t" />{m?.name ?? (t.mark?.who || '담당 없음')}</span></div>; })}</div></section>)}
      {!n && <div className="panel" style={{ marginTop: 16 }}><div className="empty"><b>이 주에는 끝낸 일이 없어요</b>끝낸 일을 체크하면 여기에 모여요</div></div>}
      <p className="sub" style={{ marginTop: 16 }}>누가 더 많이 했는지 순위는 보여 주지 않아요. 12주가 지난 기록은 정리돼요.</p>
    </div>
  );
}
