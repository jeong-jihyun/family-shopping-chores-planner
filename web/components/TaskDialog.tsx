'use client';
import { mark, moveOnce, removeOnce, tasksOn, unmark, type Task } from '@/lib/chores';
import { dayLabel } from '@/lib/day';
import { jo } from '@/lib/ko';
import { act, useHome } from '@/lib/store';
import { Dialog, PickMember } from './ui';

export default function TaskDialog({ task, canDone, onEdit, onClose }: { task: Task; canDone: boolean; onEdit: (choreId: string) => void; onClose: () => void }) {
  const home = useHome(), t = tasksOn(home, task.date).find(x => x.key === task.key) ?? task;
  const done = t.mark?.st === 'done', exists = home.chores.some(c => c.id === t.chore), nm = (id: string | null) => home.members.find(m => m.id === id)?.name ?? '담당 없음';
  return (
    <Dialog title={t.name} onClose={onClose}>
      <p className="sub">{dayLabel(t.date)}{t.once ? ', 룰렛으로 뽑은 일' : ` ${t.time}, 약 ${t.min}분`}</p>
      {t.mark?.st === 'skip' ? <p style={{ margin: '16px 0' }}>이번엔 건너뛰기로 했어요.</p> : <>
        <div className="f">{done ? '누가 끝냈나요?' : t.once ? '담당 바꾸기' : '이번만 담당 바꾸기'}</div>
        <PickMember label={done ? '끝낸 사람' : '이번 담당'} members={home.members} value={t.who} none={done ? null : '담당 없음'} onPick={id => {
          if (done) act(h => mark(h, t, 'done', id), `${nm(id)} 이름으로 적었어요`); else act(h => moveOnce(h, t.key, id), `이번 ${t.name}, ${nm(id)}`);
          onClose();
        }} />
        {!done && !t.once && <p className="sub" style={{ marginTop: 8 }}>다음 주부터는 원래 담당으로 돌아가요</p>}
      </>}
      <div style={{ display: 'grid', gap: 10, marginTop: 22 }}>
        {canDone && (t.mark ? <button type="button" className="btn o" onClick={() => { act(h => unmark(h, t.key), '되돌렸어요'); onClose(); }}>{done ? '끝냄 취소' : '건너뛰기 취소'}</button> : <>
          <button type="button" className="btn" onClick={() => { act(h => mark(h, t, 'done'), `${t.name} 끝냈어요`); onClose(); }}>끝냈어요</button>
          <button type="button" className="btn s" onClick={() => { act(h => mark(h, t, 'skip'), `${t.name}, 이번엔 건너뛰어요`); onClose(); }}>이번엔 건너뛰기</button></>)}
        {t.once && <button type="button" className="btn r" onClick={() => { act(h => removeOnce(h, t), `${jo(t.name, '을', '를')} 지웠어요`); onClose(); }}>이 일 지우기</button>}
        {exists && <button type="button" className="btn o" onClick={() => onEdit(t.chore)}>요일, 시각, 담당 고치기</button>}
      </div>
    </Dialog>
  );
}
