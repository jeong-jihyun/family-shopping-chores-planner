'use client';
import { useEffect, useState } from 'react';
import AddDialog from '@/components/AddDialog';
import { Uses } from '@/components/GroupDialog';
import InviteDialog from '@/components/InviteDialog';
import MemberDialog, { RemoveDialog } from '@/components/MemberDialog';
import { Icon, KindPic, Mag } from '@/components/ui';
import { MEMBER_MAX } from '@/lib/chores';
import { jo } from '@/lib/ko';
import { WORDS } from '@/lib/kinds';
import { showCode } from '@/lib/share';
import { say, setLocalUse, updateGroup, useGroup, useReady, type Person } from '@/lib/store';

export default function People() {
  const g = useGroup(), ready = useReady(), k = WORDS[g.kind], [inv, setInv] = useState<{ who?: string } | null>(null), [edit, setEdit] = useState<Person | null>(null), [del, setDel] = useState<Person | null>(null), [add, setAdd] = useState(false);
  // 로그인하고 돌아오면 하던 초대를 이어서 연다
  useEffect(() => { const q = new URLSearchParams(location.search); if (q.has('invite')) { history.replaceState(null, '', '/people'); const t = setTimeout(() => setInv({ who: q.get('invite') || undefined })); return () => clearTimeout(t); } }, []);
  if (!ready) return null;
  const on = g.members.filter(m => m.on), wait = g.members.filter(m => !m.on);
  const use = async (p: { shop?: boolean; task?: boolean }) => {
    const n = { shop: g.shop, task: g.task, ...p }; if (!n.shop && !n.task) return say('기능은 하나 이상 켜 두어야 해요');
    if (g.local) setLocalUse(p); else { const r = await updateGroup(p); if (r.err) return say(r.err); }
    say(`${jo('shop' in p ? k.shop : k.task, '을', '를')} ${Object.values(p)[0] ? '켰어요' : '껐어요'}`);
  };
  const row = (m: Person, sub: string) => <button type="button" className="grow nm" aria-label={`${m.name} 이름 고치기`} onClick={() => setEdit(m)}><Mag m={m} /><span className="grow"><b>{m.name}</b><span className="sub">{sub}</span></span></button>;
  return <div className="nar">
    <div className="row"><KindPic k={g.kind} /><div className="grow"><h1>사람</h1><p className="sub">{k.n} 그룹, {g.local ? '이 폰에만 저장' : `${on.length}명`}</p></div></div>
    {g.members.length < MEMBER_MAX && <div className="row two"><button type="button" className="btn grow" onClick={() => setAdd(true)}><Icon n="plus" />사람 더하기</button><button type="button" className="btn s grow" onClick={() => setInv({})}>초대</button></div>}
    <div className="hd"><h2>함께 쓰는 사람</h2></div>
    <div className="panel">{on.map(m => <div className="li" key={m.id}>{row(m, m.id === g.me ? (m.owner ? '나, 그룹을 만든 사람' : '나') : m.owner ? '그룹을 만든 사람' : '함께 쓰는 중')}{m.id !== g.me && !m.owner && <button type="button" className="btn o m" aria-label={`${m.name} 내보내기`} onClick={() => setDel(m)}>내보내기</button>}</div>)}{!on.length && <div className="empty"><b>아직 나 혼자예요</b>이름만 적어 더하거나 초대할 수 있어요</div>}</div>
    <div className="hd"><h2>아직 들어오지 않은 사람</h2></div>
    <div className="panel">{wait.map(m => <div className="li inv" key={m.id}>{row(m, m.code ? `코드 ${showCode(m.code)}` : '이름만 더함')}<button type="button" className="btn s m" aria-label={`${m.name}에게 초대 보내기`} onClick={() => setInv({ who: m.id })}>{m.code ? '보내기' : '초대'}</button><button type="button" className="btn r m" aria-label={`${m.name} 삭제`} onClick={() => setDel(m)}>삭제</button></div>)}{!wait.length && <div className="empty">이름만 더했거나 초대한 사람이 여기 보여요</div>}</div>
    <div className="hd"><h2>쓰는 기능</h2></div>
    <Uses kind={g.kind} shop={g.shop} task={g.task} disabled={!g.mine} onChange={use} />
    <p className="sub" style={{ marginTop: 8 }}>{g.mine ? '꺼도 적어 둔 내용은 남아 있고, 다시 켜면 보여요.' : '그룹을 만든 사람만 바꿀 수 있어요.'}</p>
    {inv && <InviteDialog who={inv.who} onClose={() => setInv(null)} />}
    {add && <AddDialog onClose={() => setAdd(false)} />}
    {edit && <MemberDialog member={edit} onClose={() => setEdit(null)} onAgain={g.mine && !g.local && edit.on && !edit.owner ? () => { setInv({ who: edit.id }); setEdit(null); } : undefined} />}
    {del && <RemoveDialog member={del} on={del.on} onClose={() => setDel(null)} />}
  </div>;
}
