'use client';
import { useState } from 'react';
import { choices, sendAsk, WHY_MAX } from '@/lib/asks';
import { picOf, type Member, type Task } from '@/lib/chores';
import { DAYS, dow } from '@/lib/day';
import { act, newId, useHome, useToday } from '@/lib/store';
import { Dialog, Mag, Pic } from './ui';
import { useEnter } from './useEnter';

export const dayOf = (t: Pick<Task, 'date' | 'time'>, today: string) => `${t.date === today ? '오늘' : `${DAYS[dow(t.date)]}요일`}${t.time ? ` ${t.time}` : ''}`;
/** 내 일을 바꿔 달라고 부탁하기. people은 앱에 들어와 답할 수 있는 사람만 */
export default function SwapDialog({ task, people, onClose }: { task: Task; people: Member[]; onClose: () => void }) {
  const home = useHome(), today = useToday(), [now] = useState(() => Date.now()), [to, setTo] = useState(people[0]?.id ?? ''), [more, setMore] = useState(false), [why, setWhy] = useState('');
  const all = choices(home, to, today, now).sort((a, b) => Math.abs(+new Date(a.date) - +new Date(task.date)) - Math.abs(+new Date(b.date) - +new Date(task.date))), list = more ? all : all.slice(0, 3);
  const [pick, setPick] = useState<string | null>(() => all[0]?.key ?? null), name = people.find(p => p.id === to)?.name ?? '';
  const choose = (id: string) => { setTo(id); setMore(false); setPick(choices(home, id, today, now).find(t => t.date === task.date)?.key ?? choices(home, id, today, now)[0]?.key ?? null); };
  const send = () => { act(h => sendAsk(h, task, all.find(t => t.key === pick) ?? null, to, why, newId(), Date.now()), `${name}에게 부탁을 보냈어요`); onClose(); };
  const onEnter = useEnter(send);
  return <Dialog title="바꾸기 부탁" onClose={onClose}>
    <p className="sub">내 일: {task.name}, {dayOf(task, today)}</p>
    <div className="f">누구에게 부탁할까요?</div>
    <div className="chips wrap" role="group" aria-label="부탁할 사람">{people.map(m => <button type="button" key={m.id} className="chip who" aria-pressed={to === m.id} onClick={() => choose(m.id)}><Mag m={m} size="t" />{m.name}</button>)}</div>
    <div className="f">대신 내가 할 일</div>
    <div className="opt" role="group" aria-label="대신 할 일">
      {list.map(t => <button type="button" key={t.key} aria-pressed={pick === t.key} onClick={() => setPick(t.key)}><Pic k={picOf(t.name)} /><span className="grow"><b>{t.name}</b><span className="sub">{dayOf(t, today)}{t.min ? `, 약 ${t.min}분` : ''}</span></span></button>)}
      {all.length > list.length && <button type="button" className="mo" onClick={() => setMore(true)}>{name}의 다른 일 {all.length - list.length}개 보기</button>}
      <button type="button" aria-pressed={pick === null} onClick={() => setPick(null)}><Pic k="etc" /><span className="grow"><b>바꾸지 않고 부탁만</b><span className="sub">이번 한 번만 맡아 달라고 해요</span></span></button>
    </div>
    <label className="f" htmlFor="wy">이유 (안 적어도 돼요)</label><input className="in" id="wy" value={why} maxLength={WHY_MAX} placeholder="저녁에 약속이 있어요" autoComplete="off" enterKeyHint="send" onChange={e => setWhy(e.target.value)} onKeyDown={onEnter} />
    <button type="button" className="btn w" style={{ marginTop: 18 }} onClick={send}>부탁 보내기</button>
    <p className="sub" style={{ marginTop: 10 }}>24시간 동안 답이 없으면 저절로 취소돼요</p>
  </Dialog>;
}
