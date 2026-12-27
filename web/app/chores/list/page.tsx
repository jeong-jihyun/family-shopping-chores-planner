'use client';
import Link from 'next/link';
import { useState } from 'react';
import ChoreDialog from '@/components/ChoreDialog';
import { Icon, Mag, Pic } from '@/components/ui';
import { memberOf, picOf, type Chore } from '@/lib/chores';
import { DAYS } from '@/lib/day';
import { jo } from '@/lib/ko';
import { WORDS } from '@/lib/kinds';
import { useGroup, useHome, useReady } from '@/lib/store';

export default function List() {
  const home = useHome(), k = WORDS[useGroup().kind], ready = useReady(), [edit, setEdit] = useState<Chore | null | 'new'>(null);
  return (
    <div className="nar">
      <div className="top"><Link className="back" href="/chores" aria-label="요일판으로"><Icon n="back" /></Link><div className="grow"><h1>{k.task} 목록</h1><p className="sub">누르면 요일, 시각, 담당을 고칠 수 있어요</p></div></div>
      {ready && <><div className="panel">{home.chores.map(c => { const who = [...new Set(c.slots.map(s => s.who))]; return (
        <button type="button" key={c.id} className="li" onClick={() => setEdit(c)}><Pic k={picOf(c.name)} /><div className="grow"><b>{c.name}</b><span className="sub">{c.slots.length === 7 ? '매일' : c.slots.map(s => DAYS[s.d]).join('·')} {c.time}, 약 {c.min}분</span></div><span className="stack">{who.map(w => <Mag key={w ?? 'x'} m={memberOf(home, w)} size="t" />)}</span><Icon n="go" /></button>); })}
        {!home.chores.length && <div className="empty"><b>{jo(k.task, '이', '가')} 없어요</b>아래 버튼으로 하나씩 넣어 보세요</div>}</div>
        <button type="button" className="btn w" style={{ marginTop: 14 }} onClick={() => setEdit('new')}>{k.task} 추가</button></>}
      {edit && <ChoreDialog chore={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}
