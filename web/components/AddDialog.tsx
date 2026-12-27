'use client';
import { useState } from 'react';
import { addMember, checkMember, freeName, MEMBER_MAX, MEMBER_NAME_MAX } from '@/lib/chores';
import { WORDS } from '@/lib/kinds';
import { jo } from '@/lib/ko';
import { act, invite, newId, useGroup, useHome } from '@/lib/store';
import { Dialog, Mag } from './ui';
import { useEnter } from './useEnter';

/** 초대나 로그인 없이 이름만 적어 사람을 더한다. 이어서 여러 명을 더할 수 있게 열어 둔다 */
export default function AddDialog({ onClose }: { onClose: () => void }) {
  const home = useHome(), g = useGroup(), k = WORDS[g.kind], [name, setName] = useState(''), [err, setErr] = useState(''), [ok, setOk] = useState(''), [busy, setBusy] = useState(false);
  // 처음 더한 이름표가 이 폰을 쓰는 사람이 되므로, 아직 없으면 내 이름부터 받는다
  const mine = !home.me, full = home.members.length >= MEMBER_MAX;
  const add = async () => {
    const bad = checkMember(home, name); setErr(bad ?? ''); if (bad || busy) return;
    if (g.local) act(h => addMember(h, name, newId())); else { setBusy(true); const r = await invite(name.trim(), false); setBusy(false); if (r.err) return setErr(r.err); }
    setOk(mine ? '이제 함께할 사람을 적어 주세요' : `${jo(freeName(home.members, name), '을', '를')} 더했어요`); setName(''); document.getElementById('a-name')?.focus();
  };
  const onEnter = useEnter(add);
  return <Dialog title="사람 더하기" onClose={onClose}>
    {full ? <p style={{ margin: '4px 0 0' }}>한 그룹에 {MEMBER_MAX}명까지 함께 쓸 수 있어요.</p> : <form onSubmit={e => { e.preventDefault(); add(); }}>
      <label className="f" htmlFor="a-name" style={{ marginTop: 4 }}>{mine ? '먼저 내 이름' : '더할 사람 이름'}</label>
      <div className="row"><input className="in grow" id="a-name" value={name} maxLength={MEMBER_NAME_MAX} placeholder={mine ? k.me : k.who} autoComplete="off" enterKeyHint="done" onChange={e => { setName(e.target.value); setErr(''); }} onKeyDown={onEnter} /><button className="btn" disabled={busy}>{mine ? '정하기' : '더하기'}</button></div>
      <p className="err" role="alert">{err}</p><p className="sub" role="status" style={{ marginTop: 4 }}>{ok || '초대하지 않아도 담당과 룰렛에 바로 쓸 수 있어요.'}</p>
    </form>}
    {home.members.length > 0 && <div className="chips wrap" style={{ marginTop: 14 }}>{home.members.map(m => <span key={m.id} className="chip who"><Mag m={m} size="t" />{m.name}</span>)}</div>}
    <button type="button" className="btn o w" style={{ marginTop: 18 }} onClick={onClose}>다 더했어요</button>
  </Dialog>;
}
