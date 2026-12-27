'use client';
import Link from 'next/link';
import { useState } from 'react';
import ChoreDialog from '@/components/ChoreDialog';
import TaskDialog from '@/components/TaskDialog';
import TaskRow from '@/components/TaskRow';
import { Icon, Mag, Pic } from '@/components/ui';
import { memberOf, tasksOn, type Chore, type Task } from '@/lib/chores';
import { addDays, dateNum, dayLabel, DAYS, dow, shortDate, weekOf } from '@/lib/day';
import { jo } from '@/lib/ko';
import { WORDS } from '@/lib/kinds';
import { useGroup, useHome, useReady, useToday } from '@/lib/store';

export default function Chores() {
  const home = useHome(), ready = useReady(), today = useToday(), k = WORDS[useGroup().kind];
  const [next, setNext] = useState(false), [pick, setPick] = useState<string | null>(null), [open, setOpen] = useState<Task | null>(null), [edit, setEdit] = useState<Chore | null | 'new'>(null);
  if (!ready || !today) return <h1>{k.task} 요일판</h1>;
  if (!home.members.length || (!home.chores.length && !home.once.length && !Object.keys(home.marks).length)) return (
    <div className="nar"><h1>{k.task} 요일판</h1><div className="panel p soon"><Pic k="dish" /><h2>{jo(k.task, '을', '를')} 몇 개만 먼저 넣어 보세요</h2><p className="sub" style={{ margin: '6px 0 18px' }}>자주 하는 {jo(k.task, '을', '를')} 고르고 이름표를 붙이면, 누가 무엇을 맡았는지 한 주가 한눈에 보여요.</p><Link className="btn w" href="/chores/start">{k.task} 시작하기</Link><Link className="btn o w" style={{ marginTop: 10 }} href="/chores/spin">룰렛으로 한 번만 정하기</Link></div></div>
  );
  const week = weekOf(next ? addDays(today, 7) : today, home.weekStart), sel = pick && week.includes(pick) ? pick : next ? week[0] : today;
  const all = week.map(d => tasksOn(home, d)), list = all[week.indexOf(sel)], ids = new Set(home.members.map(m => m.id));
  const loose = all.some(ts => ts.some(t => !t.who || !ids.has(t.who)));
  const doneN = all.flat().filter(t => t.mark?.st === 'done').length;
  return (
    <>
      <div className="row sp bh"><div><h1>{k.task} 요일판</h1><p className="sub">{shortDate(week[0])}부터 {shortDate(week[6])}</p></div><div className="row"><Link className="btn m" href="/chores/spin"><Icon n="wheel" />룰렛</Link><button type="button" className="btn o m" onClick={() => setEdit('new')}>추가</button></div></div>
      <div className="chips wrap" style={{ marginBottom: 12 }}>{[false, true].map(n => <button type="button" key={String(n)} className="chip" aria-pressed={next === n} onClick={() => { setNext(n); setPick(null); }}>{n ? '다음 주' : '이번 주'}</button>)}</div>
      <div className="wk">
        <span />{week.map(d => <button type="button" key={d} className={`dh${d === sel ? ' sel' : ''}${d === today ? ' now' : ''}`} aria-label={dayLabel(d)} aria-pressed={d === sel} onClick={() => setPick(d)}>{DAYS[dow(d)]}<small>{dateNum(d)}</small></button>)}
        {[...home.members, ...(loose ? [null] : [])].map(m => [
          <span key={`${m?.id}-h`} title={m?.name ?? '담당 없음'}><Mag m={m} /></span>,
          ...week.map((d, i) => { const ts = all[i].filter(t => m ? t.who === m.id : !t.who || !ids.has(t.who)); return (
            <button type="button" key={`${m?.id}-${d}`} className={`cell ${m ? `m${m.color}` : 'mx'}${d === sel ? ' sel' : ''}`} aria-label={`${m?.name ?? '담당 없음'} ${dayLabel(d)} ${ts.length}개`} onClick={() => setPick(d)}>{ts.map(t => <span key={t.key} className={`nt${t.mark ? ' d' : ''}`}><em>{t.name}</em></span>)}</button>); }),
        ])}
      </div>
      <p className="sub" style={{ marginTop: 8 }}><span className="nw">진한 메모는 남은 일, 연한 메모는 끝냈거나 건너뛴 일이에요.</span><span className="wd">줄을 그은 메모는 끝냈거나 건너뛴 일이에요.</span></p>
      <div className="hd"><h2>{dayLabel(sel)}</h2><span className="sub">{list.length}개</span></div>
      <div className="panel">{list.map(t => <TaskRow key={t.key} t={t} noCheck={next} onOpen={setOpen} />)}{!list.length && <div className="empty">이날은 {jo(k.task, '이', '가')} 없어요</div>}</div>
      <div className="hd"><h2>더 보기</h2></div>
      <div className="panel">{[['/chores/list', `${k.task} 목록`, `${home.chores.length}가지`], ['/chores/log', '끝낸 기록', next ? '한 주씩 볼 수 있어요' : `이번 주 ${doneN}개`]].map(([href, l, d]) => <Link key={href} className="li" href={href}><div className="grow"><b>{l}</b><span className="sub">{d}</span></div><Icon n="go" /></Link>)}</div>
      {open && <TaskDialog task={open} canDone={!next} onClose={() => setOpen(null)} onEdit={id => { setOpen(null); setEdit(home.chores.find(c => c.id === id) ?? null); }} />}
      {edit && <ChoreDialog chore={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}
