'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import GroupDialog, { CodeForm } from '@/components/GroupDialog';
import { Tools } from '@/components/Shell';
import { Dialog, Icon, KindPic } from '@/components/ui';
import { tasksOn } from '@/lib/chores';
import { WORDS } from '@/lib/kinds';
import { left, type Home } from '@/lib/shopping';
import { openGroup, useReady, useToday, useView, type Meta } from '@/lib/store';

function left2do(m: Meta, h: Home, today: string) {
  const k = WORDS[m.kind], out: string[] = [];
  if (m.task && today) { const n = tasksOn(h, today).filter(t => t.who === h.me && !t.mark).length; out.push(n ? `오늘 내 ${k.task} ${n}개` : `오늘 내 ${k.task} 없음`); }
  if (m.shop) { const n = left(h).length; out.push(n ? `${k.list} ${n}개` : `${k.list} 없음`); }
  return out;
}
export default function Groups() {
  const { groups } = useView(), ready = useReady(), today = useToday(), router = useRouter(), [make, setMake] = useState(false), [code, setCode] = useState(false);
  return <div className="nar">
    <div className="row sp" style={{ marginBottom: 14 }}><h1>내 그룹</h1><Tools /></div>
    {ready && <><div className="gl">{groups.map(({ meta: m, home }) => <button type="button" className="gc" key={m.id} onClick={() => { openGroup(m.id); router.push('/'); }}><KindPic k={m.kind} /><span className="grow"><b>{m.name}</b><span className="sub">{WORDS[m.kind].n}, {m.local ? '이 폰에만 저장' : `${m.members.filter(x => x.on).length}명`}</span><span className="cnt">{left2do(m, home, today).map((t, i, a) => <span key={t} style={{ whiteSpace: 'nowrap' }}>{t}{i < a.length - 1 && ', '}</span>).flatMap((x, i) => i ? [' ', x] : [x])}</span></span><Icon n="go" /></button>)}</div>
      <button type="button" className="btn s w" style={{ marginTop: 16 }} onClick={() => setMake(true)}><Icon n="plus" />새 그룹 만들기</button>
      <button type="button" className="btn o w" style={{ marginTop: 10 }} onClick={() => setCode(true)}>초대 코드로 들어가기</button></>}
    {make && <GroupDialog onClose={() => setMake(false)} />}
    {code && <Dialog title="초대 코드로 들어가기" onClose={() => setCode(false)}><CodeForm /></Dialog>}
  </div>;
}
