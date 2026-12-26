'use client';
import { useState } from 'react';
import { addMember, checkMember, MEMBER_NAME_MAX, removeMember, renameMember, type Member } from '@/lib/chores';
import { act, newId, useHome } from '@/lib/store';
import { Dialog } from './ui';
import { useEnter } from './useEnter';

export default function MemberDialog({ member, onClose }: { member: Member | null; onClose: () => void }) {
  const home = useHome(), [name, setName] = useState(member?.name ?? ''), [err, setErr] = useState('');
  const save = () => {
    const bad = checkMember(home, name, member?.id); setErr(bad ?? ''); if (bad) return;
    act(h => member ? renameMember(h, member.id, name) : addMember(h, name, newId()), member ? '이름을 바꿨어요' : `${name.trim()} 이름표를 만들었어요`); onClose();
  };
  const onEnter = useEnter(save), mine = home.chores.filter(c => c.slots.some(s => s.who === member?.id)).length;
  return (
    <Dialog title={member ? '이름표 고치기' : '이름표 만들기'} onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); save(); }}>
        <label className="f" htmlFor="m-name">집에서 부르는 이름</label>
        <input className="in" id="m-name" value={name} maxLength={MEMBER_NAME_MAX} placeholder="첫째" autoComplete="off" enterKeyHint="done" autoFocus={!member} onChange={e => { setName(e.target.value); setErr(''); }} onKeyDown={onEnter} />
        <p className="err" role="alert">{err}</p>
        <button className="btn w" style={{ marginTop: 10 }}>{member ? '저장' : '만들기'}</button>
        {member && member.id !== home.me && <><button type="button" className="btn o w" style={{ marginTop: 10 }} onClick={() => { act(h => ({ ...h, me: member.id }), `이 폰을 ${member.name}의 폰으로 바꿨어요`); onClose(); }}>이 폰을 쓰는 사람으로</button>
          <button type="button" className="btn r w" style={{ marginTop: 10 }} onClick={() => { act(h => removeMember(h, member.id), `${member.name} 이름표를 뗐어요`); onClose(); }}>이름표 떼기</button>
          {mine > 0 && <p className="sub" style={{ marginTop: 8 }}>떼면 맡은 집안일 {mine}가지는 담당 없음이 돼요. 끝낸 기록은 남아요.</p>}</>}
      </form>
    </Dialog>
  );
}
