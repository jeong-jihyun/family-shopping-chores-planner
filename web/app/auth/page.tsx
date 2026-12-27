'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { finishSignIn } from '@/lib/api';
import { jo } from '@/lib/ko';
import { createGroup, say, shareLocal, sync, takeNext } from '@/lib/store';

/** 로그인하고 돌아오는 곳. 하던 일(초대, 새 그룹)을 이어서 한다 */
export default function Auth() {
  const router = useRouter(), ran = useRef(false), [err, setErr] = useState('');
  useEffect(() => {
    if (ran.current) return; ran.current = true;
    (async () => {
      if (!await finishSignIn().catch(() => false)) return setErr('로그인을 마치지 못했어요. 다시 해 주세요');
      const n = takeNext(); await sync();
      if (n.do === 'new') { const e = await createGroup(n.group); if (e) return setErr(e); say(`${jo(n.group.name, '을', '를')} 만들었어요`); return router.replace('/'); }
      if (n.do === 'invite') { const e = await shareLocal(); if (e) return setErr(e); return router.replace(`/people?invite=${n.who ?? ''}`); }
      say('로그인했어요'); router.replace('/groups');
    })();
  }, [router]);
  return <div className="nar">{err ? <><p className="note1" role="alert">{err}</p><Link className="btn w" href="/groups">내 그룹으로</Link></> : <p className="sub" role="status">로그인을 마무리하고 있어요</p>}</div>;
}
