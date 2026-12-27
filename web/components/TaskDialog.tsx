'use client';
import { mark, moveOnce, removeOnce, tasksOn, unmark, type Task } from '@/lib/chores';
import { dayLabel } from '@/lib/day';
import { jo } from '@/lib/ko';
import { useState } from 'react';
import { askOn } from '@/lib/asks';
import { act, useGroup, useHome, useToday } from '@/lib/store';
import SwapDialog from './SwapDialog';
import { Dialog, Icon, PickMember } from './ui';

export default function TaskDialog({ task, canDone, onEdit, onClose }: { task: Task; canDone: boolean; onEdit: (choreId: string) => void; onClose: () => void }) {
  const home = useHome(), t = tasksOn(home, task.date).find(x => x.key === task.key) ?? task;
  const done = t.mark?.st === 'done', exists = home.chores.some(c => c.id === t.chore), nm = (id: string | null) => home.members.find(m => m.id === id)?.name ?? '담당 없음';
  // 답할 수 있는 사람(앱에 들어온 사람)이 있을 때만 부탁할 수 있다
  const g = useGroup(), today = useToday(), [swap, setSwap] = useState(false), people = g.local ? [] : g.members.filter(m => m.on && m.id !== home.me);
  const canAsk = people.length > 0 && t.who === home.me && !t.mark && t.date >= today, asked = canAsk && !!askOn(home, t.key, today, Date.now());
  if (swap) return <SwapDialog task={t} people={people} onClose={onClose} />;
  return (
    <Dialog title={t.name} onClose={onClose}>
      <p className="sub">{dayLabel(t.date)}{t.once ? ', 뽑기로 정한 일' : ` ${t.time}, 약 ${t.min}분`}</p>
      {t.mark?.st === 'skip' ? <p style={{ margin: '16px 0' }}>이번엔 건너뛰기로 했어요.</p> : <>
        <div className="f">{done ? '누가 끝냈나요?' : t.once ? '담당 바꾸기' : '이번만 담당 바꾸기'}</div>
        <PickMember label={done ? '끝낸 사람' : '이번 담당'} members={home.members} value={t.who} none={done ? null : '담당 없음'} onPick={id => {
          if (done) act(h => mark(h, t, 'done', id), `${nm(id)} 이름으로 적었어요`); else act(h => moveOnce(h, t.key, id), `이번 ${t.name}, ${nm(id)}`);
          onClose();
        }} />
        {!done && !t.once && <p className="sub" style={{ marginTop: 8 }}>다음 주부터는 원래 담당으로 돌아가요</p>}
      </>}
      <div style={{ display: 'grid', gap: 10, marginTop: 22 }}>
        {canAsk && (asked ? <p className="note1" style={{ margin: 0 }}>바꾸기 부탁의 답을 기다리고 있어요</p> : <button type="button" className="btn s" style={{ order: 1 }} onClick={() => setSwap(true)}><Icon n="swap" />바꿔 달라고 부탁하기</button>)}
        {canDone && (t.mark ? <button type="button" className="btn o" onClick={() => { act(h => unmark(h, t.key), '되돌렸어요'); onClose(); }}>{done ? '끝냄 취소' : '건너뛰기 취소'}</button> : <>
          <button type="button" className="btn" onClick={() => { act(h => mark(h, t, 'done'), `${t.name} 끝냈어요`); onClose(); }}>끝냈어요</button>
          <button type="button" className="btn o" style={{ order: 2 }} onClick={() => { act(h => mark(h, t, 'skip'), `${t.name}, 이번엔 건너뛰어요`); onClose(); }}>이번엔 건너뛰기</button></>)}
        {t.once && <button type="button" className="btn r" style={{ order: 4 }} onClick={() => { act(h => removeOnce(h, t), `${jo(t.name, '을', '를')} 지웠어요`); onClose(); }}>이 일 지우기</button>}
        {exists && <button type="button" className="btn o" style={{ order: 3 }} onClick={() => onEdit(t.chore)}>요일, 시각, 담당 고치기</button>}
      </div>
    </Dialog>
  );
}
