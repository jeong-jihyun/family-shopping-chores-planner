'use client';
import { useState } from 'react';
import { checkMember, MEMBER_NAME_MAX, addMember, removeMember, renameMember, type Member } from '@/lib/chores';
import { jo } from '@/lib/ko';
import { WORDS } from '@/lib/kinds';
import { act, newId, removePerson, renamePerson, say, useGroup, useHome } from '@/lib/store';
import { Dialog } from './ui';
import { useEnter } from './useEnter';

/** 이름 바꾸기. 이 폰에만 있는 그룹이면 이름표 만들기와 '이 폰을 쓰는 사람' 바꾸기도 한다 */
export default function MemberDialog({ member, onClose, onAgain }: { member: Member | null; onClose: () => void; onAgain?: () => void }) {
  const home = useHome(), g = useGroup(), [name, setName] = useState(member?.name ?? ''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const save = async () => {
    const bad = checkMember(home, name, member?.id); setErr(bad ?? ''); if (bad || busy) return;
    if (g.local) act(h => member ? renameMember(h, member.id, name) : addMember(h, name, newId()), member ? '이름을 바꿨어요' : `${name.trim()} 이름표를 만들었어요`);
    else if (member) { setBusy(true); const r = await renamePerson(member.id, name.trim()); setBusy(false); if (r.err) return setErr(r.err); say('이름을 바꿨어요'); }
    onClose();
  };
  const onEnter = useEnter(save);
  return (
    <Dialog title={member ? '이름 고치기' : '이름표 만들기'} onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); save(); }}>
        <label className="f" htmlFor="m-name">그룹에서 부르는 이름</label>
        <input className="in" id="m-name" value={name} maxLength={MEMBER_NAME_MAX} placeholder={WORDS[g.kind].me} autoComplete="off" enterKeyHint="done" autoFocus={!member} onChange={e => { setName(e.target.value); setErr(''); }} onKeyDown={onEnter} />
        <p className="err" role="alert">{err}</p>
        <button className="btn w" style={{ marginTop: 10 }} disabled={busy}>{member ? '저장' : '만들기'}</button>
        {member && g.local && member.id !== home.me && <button type="button" className="btn o w" style={{ marginTop: 10 }} onClick={() => { act(h => ({ ...h, me: member.id }), `이 폰을 ${member.name}의 폰으로 바꿨어요`); onClose(); }}>이 폰을 쓰는 사람으로</button>}
        {onAgain && <><button type="button" className="btn o w" style={{ marginTop: 10 }} onClick={onAgain}>폰을 바꿨어요, 다시 초대</button><p className="sub" style={{ marginTop: 8 }}>새 코드로 들어오면 전에 쓰던 이름과 맡은 일을 이어받고, 옛 폰은 끊겨요.</p></>}
      </form>
    </Dialog>
  );
}
export function RemoveDialog({ member, on, onClose }: { member: Member & { code?: string | null }; on: boolean; onClose: () => void }) {
  const home = useHome(), g = useGroup(), [busy, setBusy] = useState(false), [err, setErr] = useState(''), n = home.chores.filter(c => c.slots.some(s => s.who === member.id)).length, k = WORDS[g.kind], tag = g.local || !member.code;
  const go = async () => {
    const text = on ? `${jo(member.name, '을', '를')} 내보냈어요` : tag ? `${member.name} 이름표를 뗐어요` : `${member.name} 초대를 삭제했어요`;
    if (g.local) act(h => removeMember(h, member.id), text); else { setBusy(true); const r = await removePerson(member.id); setBusy(false); if (r.err) return setErr(r.err); say(text); }
    onClose();
  };
  return <Dialog title={on ? `${jo(member.name, '을', '를')} 내보낼까요?` : tag ? `${member.name} 이름표를 뗄까요?` : `${member.name} 초대를 삭제할까요?`} onClose={onClose}>
    <p style={{ margin: '6px 0 18px' }}>{on ? `더는 ${jo(g.name, '을', '를')} 볼 수 없어요. ` : tag ? '' : '보낸 코드로 들어올 수 없게 돼요. '}{n > 0 && `맡은 ${k.task} ${n}가지는 담당 없음이 돼요. `}끝낸 기록은 남아요.</p>
    <p className="err" role="alert">{err}</p>
    <div className="row"><button type="button" className="btn o grow" onClick={onClose}>그만두기</button><button type="button" className="btn r grow" disabled={busy} onClick={go}>{on ? '내보내기' : tag ? '떼기' : '삭제'}</button></div>
  </Dialog>;
}
