'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useEnter } from '@/components/useEnter';
import { finishSignIn, signedIn } from '@/lib/api';
import { addMember, checkMember, MEMBER_NAME_MAX } from '@/lib/chores';
import { jo } from '@/lib/ko';
import { WORDS } from '@/lib/kinds';
import { refresh } from '@/lib/phone';
import { act, createGroup, newId, openGroup, say, shareLocal, sync, takeNext, unsaved, useHome } from '@/lib/store';

/** 로그인하고 돌아오는 곳. 하던 일(초대, 새 그룹)을 이어서 하고, 이 폰에만 있던 기록을 서버에 저장한다. ?save=1이면 저장만 한다 */
export default function Auth() {
  const router = useRouter(), home = useHome(), ran = useRef(false), [err, setErr] = useState(''), [ask, setAsk] = useState(false), [name, setName] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState(false);
  const save = useCallback(async () => {
    const e = await shareLocal(); if (e) return setErr(`${e} 기록은 이 폰에 그대로 있어요.`);
    say('로그인했어요. 기록을 서버에 저장했어요'); router.replace('/');
  }, [router]);
  useEffect(() => {
    if (ran.current) return; ran.current = true;
    (async () => {
      const only = new URLSearchParams(location.search).has('save');
      if (only ? !signedIn() : !await finishSignIn().then(ok => { if (ok) refresh(); return ok; }, () => false)) return setErr('로그인을 마치지 못했어요. 다시 해 주세요');
      const n = only ? { do: 'none' as const } : takeNext(); await sync();
      if (n.do === 'new') { const e = await createGroup(n.group); if (e) return setErr(e); say(`${jo(n.group.name, '을', '를')} 만들었어요`); return router.replace('/'); }
      if (n.do === 'invite') { const e = await shareLocal(); if (e) return setErr(e); return router.replace(`/people?invite=${n.who ?? ''}`); }
      const h = unsaved(); if (!h) { say('로그인했어요'); return router.replace('/groups'); }
      if (!h.me) { openGroup('local'); return setAsk(true); }
      await save();
    })();
  }, [router, save]);
  const go = async () => { if (busy) return; const b = checkMember(home, name); if (b) return setBad(b); openGroup('local'); act(h => addMember(h, name, newId())); setBusy(true); await save(); setBusy(false); };
  const onEnter = useEnter(go);
  return <div className="nar">{err ? <><p className="note1" role="alert">{err}</p><Link className="btn w" href="/groups">내 그룹으로</Link></>
    : ask ? <><h1>로그인했어요</h1><p style={{ margin: '6px 0 4px' }}>이름을 적으면 기록을 서버에 저장해요. 폰을 바꿔도 로그인하면 그대로 보여요.</p><form onSubmit={e => { e.preventDefault(); go(); }}><label className="f" htmlFor="a-name">여기서 쓸 내 이름</label><input className="in" id="a-name" value={name} maxLength={MEMBER_NAME_MAX} placeholder={WORDS.fam.me} autoComplete="off" enterKeyHint="done" onChange={e => { setName(e.target.value); setBad(''); }} onKeyDown={onEnter} /><p className="err" role="alert">{bad}</p><button className="btn w" style={{ marginTop: 10 }} disabled={busy}>{busy ? '저장하는 중' : '저장하고 시작하기'}</button></form></>
    : <p className="sub" role="status">로그인을 마무리하고 있어요</p>}</div>;
}
