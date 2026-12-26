'use client';
import { useState } from 'react';
import MemberDialog from '@/components/MemberDialog';
import { Icon, Mag, Pic } from '@/components/ui';
import { MEMBER_MAX, type Member } from '@/lib/chores';
import { useHome, useReady } from '@/lib/store';

export default function Family() {
  const home = useHome(), ready = useReady(), [edit, setEdit] = useState<Member | null | 'new'>(null), n = home.members.length;
  return (
    <>
      <div className="row sp" style={{ marginBottom: 14 }}><div><h1>{ready ? home.house : '가족'}</h1><p className="sub">{!ready ? '\u00a0' : n ? `이름표 ${n}개` : '아직 이름표가 없어요'}</p></div>{ready && n < MEMBER_MAX && <button type="button" className="btn m" onClick={() => setEdit('new')}><Icon n="plus" />이름표</button>}</div>
      {ready && (n ? <div className="pick fam">{home.members.map(m => <button type="button" key={m.id} className="row" onClick={() => setEdit(m)}><Mag m={m} size="b" /><span className="grow">{m.name}<small>{m.id === home.me ? '이 폰을 쓰는 사람' : `맡은 집안일 ${home.chores.filter(c => c.slots.some(s => s.who === m.id)).length}가지`}</small></span><Icon n="go" /></button>)}</div>
        : <div className="panel p soon"><Pic k="door" /><h2>가족 이름표를 만들어 보세요</h2><p className="sub" style={{ margin: '6px 0 18px' }}>이 폰을 쓰는 사람부터 만들면 돼요.</p><button type="button" className="btn w" onClick={() => setEdit('new')}>이름표 만들기</button></div>)}
      <div className="hd"><h2>가족 폰과 함께 쓰기</h2></div>
      <div className="panel p"><b>3단계에서 열려요</b><p className="sub" style={{ marginTop: 4 }}>초대 링크를 보내면 가족이 자기 이름표를 골라 들어와요. 지금 만든 이름표와 집안일이 그대로 이어져요.</p></div>
      {edit && <MemberDialog member={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}
