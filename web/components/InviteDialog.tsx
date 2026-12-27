'use client';
import { useEffect, useState } from 'react';
import { checkMember, MEMBER_NAME_MAX, addMember } from '@/lib/chores';
import { WORDS } from '@/lib/kinds';
import { copy, inviteText, showCode, smsLink } from '@/lib/share';
import { act, codeFor, invite, newId, shareLocal, useGroup, useHome, useView, type Next } from '@/lib/store';
import LoginDialog from './LoginDialog';
import { Dialog } from './ui';
import { useEnter } from './useEnter';

/** 보낼 준비가 된 코드. 카카오톡, 문자, 복사 */
export function SendDialog({ name, code, onClose }: { name: string; code: string; onClose: () => void }) {
  const home = useHome(), g = useGroup(), text = inviteText(home.members.find(m => m.id === home.me)?.name ?? '', g.name, code), [tip, setTip] = useState('');
  const kakao = async () => {
    if (navigator.share) try { await navigator.share({ text }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    setTip(await copy(text) ? '초대 글을 복사했어요. 카카오톡 대화방에 붙여 넣어 주세요' : '초대 글을 길게 눌러 복사해 주세요');
  };
  return <Dialog title={`${name} 초대`} onClose={onClose}>
    <div className="code"><span className="sub">초대 코드</span><b>{showCode(code)}</b></div>
    <div className="msg"><span className="sub">이렇게 보내져요</span><p style={{ whiteSpace: 'pre-line' }}>{text}</p></div>
    <div role="status">{tip && <p className="tip">{tip}</p>}</div>
    <button type="button" className="btn w ka" onClick={kakao}>카카오톡으로 보내기</button>
    <a className="btn w" style={{ marginTop: 10 }} href={smsLink(text)}>문자로 보내기</a>
    <button type="button" className="btn o w" style={{ marginTop: 10 }} onClick={async () => setTip(await copy(text) ? '복사했어요' : '초대 글을 길게 눌러 복사해 주세요')}>복사</button>
    <p className="sub" style={{ marginTop: 12 }}>카카오톡은 공유 창에서 골라 주세요. 이 코드는 한 사람만 쓸 수 있고 7일 뒤에 닫혀요.</p>
  </Dialog>;
}
/** 초대할 이름 → (처음이면 내 이름) → 로그인 → 코드. who가 있으면 이미 있는 이름표에 코드를 붙인다 */
export default function InviteDialog({ who, onClose }: { who?: string; onClose: () => void }) {
  const home = useHome(), g = useGroup(), { signed } = useView(), k = WORDS[g.kind], tag = home.members.find(m => m.id === who);
  const [name, setName] = useState(''), [me, setMe] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [login, setLogin] = useState<Next | null>(null), [done, setDone] = useState<{ name: string; code: string } | null>(null);
  const needMe = !home.me, form = needMe || !tag;
  const run = async () => {
    if (busy) return; let h = home, target = tag;
    if (needMe) { const bad = checkMember(h, me); if (bad) return setErr(bad); h = addMember(h, me, newId()); }
    if (!target) { const bad = checkMember(h, name); if (bad) return setErr(bad); }
    setErr('');
    if (g.local) {
      // 이 폰에만 있던 그룹: 이름표를 먼저 남겨 두면 로그인하고 돌아와도 이어진다
      if (!target) { h = addMember(h, name, newId()); target = h.members[h.members.length - 1]; } if (h !== home) act(() => h);
      if (!signed) return setLogin({ do: 'invite', who: target.id });
      setBusy(true); const bad = await shareLocal(); if (bad) { setBusy(false); return setErr(bad); }
    }
    setBusy(true); const r = target ? await codeFor(target.id) : await invite(name.trim()); setBusy(false);
    if (r.err) setErr(r.err); else setDone({ name: target?.name ?? name.trim(), code: r.code as string });
  };
  const onEnter = useEnter(run);
  // 이미 있는 이름표면 물을 것이 없으니 바로 만든다
  const [auto] = useState(!form); useEffect(() => { if (auto) { const t = setTimeout(run); return () => clearTimeout(t); } }, []); // eslint-disable-line
  if (done) return <SendDialog {...done} onClose={onClose} />;
  if (login) return <LoginDialog next={login} onClose={onClose} />;
  return <Dialog title={tag ? `${tag.name} 초대` : '초대할 사람'} onClose={onClose}>
    <form onSubmit={e => { e.preventDefault(); run(); }}>
      {needMe && <><label className="f" htmlFor="v-me" style={{ marginTop: 4 }}>여기서 쓸 내 이름</label><input className="in" id="v-me" value={me} maxLength={MEMBER_NAME_MAX} placeholder={k.me} autoComplete="off" onChange={e => { setMe(e.target.value); setErr(''); }} onKeyDown={onEnter} /></>}
      {!tag && <><label className="f" htmlFor="v-name" style={needMe ? undefined : { marginTop: 4 }}>그룹에서 부를 이름</label><input className="in" id="v-name" value={name} maxLength={MEMBER_NAME_MAX} placeholder={k.who} autoComplete="off" enterKeyHint="done" onChange={e => { setName(e.target.value); setErr(''); }} onKeyDown={onEnter} /></>}
      <p className="err" role="alert">{err}</p>
      {(form || err || busy) && <button className="btn w" style={{ marginTop: 8 }} disabled={busy}>{busy ? '코드를 만드는 중' : err && !form ? '다시 하기' : '초대 코드 만들기'}</button>}
    </form>
  </Dialog>;
}
