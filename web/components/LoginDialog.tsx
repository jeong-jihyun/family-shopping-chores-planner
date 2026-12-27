'use client';
import { useState } from 'react';
import { MSG, signIn, type Provider } from '@/lib/api';
import { keepNext, type Next } from '@/lib/store';
import { inKakao, openOutside } from '@/lib/share';
import { Dialog } from './ui';

const LIST: [Provider, string][] = [['kakao', '카카오로 계속하기'], ['custom:naver', '네이버로 계속하기'], ['google', '구글로 계속하기']];
export default function LoginDialog({ next, onClose }: { next: Next; onClose: () => void }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const go = async (p: Provider) => {
    // 구글은 카카오톡 안에서 여는 화면의 로그인을 막는다
    if (p === 'google' && inKakao()) return setErr('구글은 카카오톡 안에서 로그인할 수 없어요. 카카오로 계속하거나 기본 브라우저에서 열어 주세요');
    setBusy(true); setErr(''); keepNext(next); try { await signIn(p); } catch { setErr(MSG.net); setBusy(false); }
  };
  return <Dialog title="로그인" onClose={onClose}>
    <p style={{ margin: '4px 0 16px' }}>로그인하면 기록을 서버에 저장해서 폰을 바꿔도 그대로 보여요. 초대받은 사람은 로그인 없이 들어와요.</p>
    {LIST.map(([p, t]) => <button type="button" key={p} className="btn o w" style={{ marginBottom: 10 }} disabled={busy} onClick={() => go(p)}>{t}</button>)}
    <p className="err" role="alert">{err}</p>{err && inKakao() && <button type="button" className="btn s w" onClick={() => openOutside(location.href)}>기본 브라우저에서 열기</button>}
  </Dialog>;
}
