'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Dialog, Icon, Mag, Pic, PickMember } from '@/components/ui';
import AddDialog from '@/components/AddDialog';
import WeekGrid from '@/components/WeekGrid';
import { GUEST, memberOf, picOf, type Member, type Share } from '@/lib/chores';
import { dayLabel, DAYS, shortDate } from '@/lib/day';
import { jo } from '@/lib/ko';
import { WORDS } from '@/lib/kinds';
import { applyPlan, asIs, hours, nextWeek, planned, setShare, shareOf, suggest, WEIGHTS } from '@/lib/split';
import { act, useGroup, useHome, useReady, useToday } from '@/lib/store';

const flip = <T,>(a: T[], x: T) => (a.includes(x) ? a.filter(y => y !== x) : [...a, x]);
export default function Split() {
  const home = useHome(), ready = useReady(), today = useToday(), k = WORDS[useGroup().kind], router = useRouter();
  // 이미 정한 주를 다시 열면 정한 그대로 보여 주고, 다시 나눌 때만 바꾼다
  const [again, setAgain] = useState(false), [mine, setMine] = useState<Record<string, string>>({}), [day, setDay] = useState(''), [edit, setEdit] = useState<Member | null>(null), [one, setOne] = useState(''), [ask, setAsk] = useState(false), [add, setAdd] = useState(false);
  if (!ready || !today) return null;
  const week = nextWeek(home, today), kept = planned(home, today) && !again, list = (kept ? asIs : suggest)(home, today, mine), sel = week.includes(day) ? day : week[0];
  const on = list.filter(p => p.t.date === sel), load = (id: string) => list.reduce((a, p) => a + (p.who === id ? p.t.min : 0), 0), top = Math.max(1, ...home.members.map(m => load(m.id))), bad = list.filter(p => !p.who).length, cur = list.find(p => p.t.key === one), member = edit && memberOf(home, edit.id);
  const change = (s: Share) => { setAgain(true); act(h => setShare(h, member!.id, s)); };
  const save = (every: boolean) => { act(h => applyPlan(h, list, today, every), every ? '매주 이대로 맡아요' : '다음 주 담당을 정했어요'); router.push('/chores#next'); };
  const head = <div className="top"><Link className="back" href="/chores" aria-label="요일판으로"><Icon n="back" /></Link><div className="grow"><h1>다음 주 나누기</h1><p className="sub">{shortDate(week[0])}부터 {shortDate(week[6])}</p></div></div>;
  const dlg = add && <AddDialog onClose={() => setAdd(false)} />;
  if (home.members.length < 2 || !list.length) return <div className="rl sl">{head}<div className="rc"><p style={{ margin: '0 0 12px' }}>{home.members.length < 2 ? '두 명부터 나눌 수 있어요. 사람을 먼저 더해 주세요.' : `다음 주에 나눌 ${jo(k.task, '이', '가')} 없어요.`}</p>{home.members.length < 2 ? <button type="button" className="btn s w" style={{ marginBottom: 10 }} onClick={() => setAdd(true)}>사람 더하기</button> : <Link className="btn s w" style={{ marginBottom: 10 }} href="/chores/list">{k.task} 넣기</Link>}</div>{dlg}</div>;
  return (
    <div className="rl sl">{head}
      <div className="sg">
        <div>
          <div className="rc"><h2>맡는 시간</h2>{home.members.map(m => { const s = shareOf(home, m), n = load(m.id); return (
            <button type="button" key={m.id} className={`wr m${m.color}`} aria-label={`${m.name}, ${n ? hours(n) : '맡은 일 없음'}, 몫 고치기`} onClick={() => setEdit(m)}><Mag m={m} /><span className="grow"><span className="row sp"><b>{m.name}</b><b className="tm">{n ? hours(n) : '없음'}</b></span><span className="br"><i style={{ width: `${(n / top) * 100}%` }} /></span>
              <span className="sub">{GUEST.test(m.name) && !s.w ? '아직 들어오지 않았어요' : [WEIGHTS.find(w => w[0] === s.w)?.[1] ?? '보통', s.off.length ? `${[...s.off].sort().map(d => DAYS[d]).join('·')} 어려움` : ''].filter(Boolean).join(', ')}</span></span><Icon n="go" /></button>); })}</div>
          <p className="sub nt1">이름을 누르면 몫과 어려운 요일을 바꿀 수 있어요.</p>
          {kept && <button type="button" className="btn s w" style={{ marginBottom: 18 }} onClick={() => { setMine({}); setAgain(true); }}>처음부터 다시 나누기</button>}
        </div>
        <div>
          <WeekGrid week={week} days={week.map(d => list.filter(p => p.t.date === d).map(p => ({ ...p.t, who: p.who })))} members={home.members} sel={sel} today={today} onPick={setDay} />
          <div className="hd"><h2>{dayLabel(sel)}</h2><span className="sub">{on.length}개</span></div>
          <div className="panel">{on.map(p => { const m = memberOf(home, p.who); return <button type="button" className="li" key={p.t.key} aria-label={`${p.t.name}, ${m?.name ?? '담당 없음'}, 담당 바꾸기`} onClick={() => setOne(p.t.key)}><Pic k={picOf(p.t.name)} /><span className="grow"><b>{p.t.name}</b><span className="sub">약 {p.t.min}분{p.own && ', 직접 정함'}</span></span><span className="own chg"><Mag m={m} size="t" />{m?.name ?? '담당 없음'}<Icon n="swap" /></span></button>; })}{!on.length && <div className="empty">이날은 {jo(k.task, '이', '가')} 없어요</div>}</div>
        </div>
      </div>
      <div className="gos"><button type="button" className="btn go w" onClick={() => { if (!bad) return setAsk(true); setDay(list.find(p => !p.who)!.t.date); setOne(list.find(p => !p.who)!.t.key); }}>{bad ? `담당 없는 일 ${bad}개 정하기` : '이대로 정하기'}</button></div>
      {member && (s => <Dialog title={member.name} onClose={() => setEdit(null)}>
        <div className="f" style={{ marginTop: 8 }}>얼마나 맡을까요?</div><div className="chips wrap">{WEIGHTS.map(([w, l]) => <button type="button" key={w} className="chip" aria-pressed={s.w === w} onClick={() => change({ ...s, w })}>{l}</button>)}</div>
        <div className="f">어려운 요일</div><div className="days x">{DAYS.map((d, i) => <button type="button" key={d} aria-label={`${d}요일`} aria-pressed={s.off.includes(i)} onClick={() => change({ ...s, off: flip(s.off, i) })}>{d}</button>)}</div>
        <div className="f">맡지 않을 일</div><div className="chips wrap">{home.chores.map(c => <button type="button" key={c.id} className="chip" aria-pressed={s.no.includes(c.id)} onClick={() => change({ ...s, no: flip(s.no, c.id) })}>{c.name}</button>)}</div>
        <button type="button" className="btn w" style={{ marginTop: 22 }} onClick={() => setEdit(null)}>확인</button>
      </Dialog>)(shareOf(home, member))}
      {cur && <Dialog title={cur.t.name} onClose={() => setOne('')}>
        <p className="sub">{dayLabel(cur.t.date)} {cur.t.time}, 약 {cur.t.min}분</p><div className="f">누가 할까요?</div>
        <PickMember label="담당" members={home.members} value={cur.who} none={null} onPick={id => { setMine(o => ({ ...o, [cur.t.key]: id! })); setOne(''); }} />
        {cur.own && <button type="button" className="btn s w" style={{ marginTop: 18 }} onClick={() => { setMine(o => { const { [cur.t.key]: _, ...r } = o; return r; }); setOne(''); }}>직접 정한 것 취소</button>}
      </Dialog>}
      {dlg}
      {ask && <Dialog title="언제까지 이렇게 할까요?" onClose={() => setAsk(false)}>
        <div className="pick" style={{ gridTemplateColumns: '1fr', marginTop: 12 }}><button type="button" onClick={() => save(false)}>다음 주만<small>그다음 주부터는 원래 담당으로 돌아가요</small></button><button type="button" onClick={() => save(true)}>매주 이대로<small>다시 나눌 때까지 같은 담당이 이어져요</small></button></div>
      </Dialog>}
    </div>
  );
}
