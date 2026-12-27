'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import ChoreDialog from '@/components/ChoreDialog';
import TaskDialog from '@/components/TaskDialog';
import TaskRow from '@/components/TaskRow';
import WeekGrid from '@/components/WeekGrid';
import { Icon, Mag, Pic } from '@/components/ui';
import { memberOf, tasksOn, type Chore, type Task } from '@/lib/chores';
import { addDays, dayLabel, shortDate, weekOf } from '@/lib/day';
import { jo } from '@/lib/ko';
import { WORDS } from '@/lib/kinds';
import { planned } from '@/lib/split';
import { useGroup, useHome, useReady, useToday } from '@/lib/store';

export default function Chores() {
  const home = useHome(), ready = useReady(), today = useToday(), k = WORDS[useGroup().kind];
  const [next, setNext] = useState(false), [pick, setPick] = useState<string | null>(null), [open, setOpen] = useState<Task | null>(null), [edit, setEdit] = useState<Chore | null | 'new'>(null);
  // 나누기를 정하고 돌아오면 다음 주를 보여 준다
  useEffect(() => { if (location.hash === '#next') { history.replaceState(null, '', '/chores'); const t = setTimeout(() => { setNext(true); scrollTo(0, 0); }); return () => clearTimeout(t); } }, []);
  if (!ready || !today) return <h1>{k.task} 요일판</h1>;
  if (!home.members.length || (!home.chores.length && !home.once.length && !Object.keys(home.marks).length)) return (
    <div className="nar"><h1>{k.task} 요일판</h1><div className="panel p soon"><Pic k="dish" /><h2>{jo(k.task, '을', '를')} 몇 개만 먼저 넣어 보세요</h2><p className="sub" style={{ margin: '6px 0 18px' }}>자주 하는 {jo(k.task, '을', '를')} 고르고 이름표를 붙이면, 누가 무엇을 맡았는지 한 주가 한눈에 보여요.</p><Link className="btn w" href="/chores/start">{k.task} 시작하기</Link><Link className="btn o w" style={{ marginTop: 10 }} href="/chores/spin">룰렛으로 한 번만 정하기</Link></div></div>
  );
  const week = weekOf(next ? addDays(today, 7) : today, home.weekStart), sel = pick && week.includes(pick) ? pick : next ? week[0] : today;
  const all = week.map(d => tasksOn(home, d)), list = all[week.indexOf(sel)];
  const doneN = all.flat().filter(t => t.mark?.st === 'done').length;
  const stack = <span className="stack">{home.members.slice(0, 4).map(m => <Mag key={m.id} m={m} />)}</span>;
  return (
    <>
      <div className="row sp bh"><div><h1>{k.task} 요일판</h1><p className="sub">{shortDate(week[0])}부터 {shortDate(week[6])}</p></div><div className="row"><Link className="btn m" href="/chores/spin"><Icon n="wheel" />룰렛</Link><button type="button" className="btn o m" onClick={() => setEdit('new')}>추가</button></div></div>
      <div className="chips wrap" style={{ marginBottom: 12 }}>{[false, true].map(n => <button type="button" key={String(n)} className="chip" aria-pressed={next === n} onClick={() => { setNext(n); setPick(null); }}>{n ? '다음 주' : '이번 주'}</button>)}</div>
      {next && home.members.length > 1 && all.some(ts => ts.length) && (planned(home, today)
        ? <Link className="ny done" href="/chores/split">{stack}<span className="grow"><b>담당을 정했어요</b><span className="sub">누르면 고칠 수 있어요</span></span><Icon n="go" /></Link>
        : <div className="ny">{stack}<div className="grow"><b>다음 주는 누가 맡을까요?</b><span className="sub">걸리는 시간과 되는 요일에 맞춰 나눠 드려요</span></div><Link className="btn w" href="/chores/split">고르게 나누기</Link></div>)}
      <WeekGrid week={week} days={all} members={home.members} sel={sel} today={today} onPick={setPick} />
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
