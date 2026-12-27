'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CodeForm } from '@/components/GroupDialog';
import { Icon, Mag } from '@/components/ui';
import { useEnter } from '@/components/useEnter';
import { GUEST, MEMBER_NAME_MAX } from '@/lib/chores';
import { jo } from '@/lib/ko';
import { WORDS } from '@/lib/kinds';
import { cleanCode, inKakao, openOutside } from '@/lib/share';
import { join, openGroup, peek, say, useReady, type Peek } from '@/lib/store';

export default function Join() {
  const ready = useReady(), router = useRouter(), [p, setP] = useState<Peek | null>(null), [bad, setBad] = useState(''), [name, setName] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [wait, setWait] = useState(true);
  const code = ready ? cleanCode(new URLSearchParams(location.search).get('c') ?? '') : '';
  useEffect(() => { if (!ready) return; let off = false; (code ? peek(code) : Promise.resolve(null)).then(r => { if (off) return; setWait(false); if (!r) return; if ('err' in r) setBad(r.err); else { setP(r); setName(GUEST.test(r.who) ? '' : r.who); } }); return () => { off = true; }; }, [ready, code]);
  const go = async () => {
    if (!p || busy) return; const n = name.trim(); if (!n) return setErr('이름을 적어 주세요');
    setBusy(true); const e = await join(code, n); setBusy(false); if (e) return setErr(e); say(`${jo(p.name, '에', '에')} 들어왔어요`); router.push('/');
  };
  const onEnter = useEnter(go);
  if (!ready || wait) return <div className="nar"><p className="sub" role="status">초대를 확인하고 있어요</p></div>;
  if (!p) return <div className="nar"><div className="top"><button type="button" className="back" aria-label="내 그룹으로" onClick={() => router.push('/groups')}><Icon n="back" /></button><h1>초대 코드로 들어가기</h1></div>{bad && <p className="note1" role="alert">{bad}</p>}<CodeForm /></div>;
  return <div className="nar jn">
    {inKakao() && !p.in && <div className="note1"><b>카카오톡 안에서 열렸어요</b><br />기본 브라우저에서 들어가면 다음에도 그대로 이어져요.<button type="button" className="btn w" onClick={() => openOutside(location.href)}>기본 브라우저에서 열기</button></div>}
    <div className={`hero k-${p.kind}`}><p>{p.from}님이 초대했어요</p><h1>{p.name}</h1><p>{WORDS[p.kind].n} 그룹, {p.members.length}명이 함께 써요</p><div className="stk">{p.members.slice(0, 6).map(m => <Mag key={m.id} m={m} size="b" />)}</div></div>
    {p.in ? <><p style={{ margin: '20px 0 12px' }}>이미 들어와 있는 그룹이에요.</p><button type="button" className="btn w" onClick={() => { openGroup(p.id); router.push('/'); }}>그룹 열기</button></>
      : <form onSubmit={e => { e.preventDefault(); go(); }}><label className="f" htmlFor="j-name">그룹에서 쓸 내 이름</label><input className="in" id="j-name" value={name} maxLength={MEMBER_NAME_MAX} placeholder={WORDS[p.kind].who} autoComplete="off" enterKeyHint="done" onChange={e => { setName(e.target.value); setErr(''); }} onKeyDown={onEnter} /><p className="err" role="alert">{err}</p><button className="btn w" style={{ marginTop: 10 }} disabled={busy}>{busy ? '들어가는 중' : '들어가기'}</button><p className="sub" style={{ marginTop: 12 }}>로그인이나 앱 설치는 필요 없어요.</p></form>}
  </div>;
}
