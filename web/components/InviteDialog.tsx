'use client';
import { useEffect, useState } from 'react';
import { addMember, checkMember, GUEST, guestName, MEMBER_MAX, MEMBER_NAME_MAX } from '@/lib/chores';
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
  return <Dialog title={!name || GUEST.test(name) ? '초대 코드 보내기' : `${name} 초대`} onClose={onClose}>
    <div className="code"><span className="sub">초대 코드</span><b>{showCode(code)}</b></div>
    <div className="msg"><span className="sub">이렇게 보내져요</span><p style={{ whiteSpace: 'pre-line' }}>{text}</p></div>
    <div role="status">{tip && <p className="tip">{tip}</p>}</div>
    <button type="button" className="btn w ka" onClick={kakao}>카카오톡으로 보내기</button>
    <a className="btn w" style={{ marginTop: 10 }} href={smsLink(text)}>문자로 보내기</a>
    <button type="button" className="btn o w" style={{ marginTop: 10 }} onClick={async () => setTip(await copy(text) ? '복사했어요' : '초대 글을 길게 눌러 복사해 주세요')}>복사</button>
    <p className="sub" style={{ marginTop: 12 }}>카카오톡은 공유 창에서 골라 주세요. 이 코드는 한 사람만 쓸 수 있고 7일 뒤에 닫혀요.</p>
  </Dialog>;
}
/** (처음이면 내 이름) → 로그인 → 코드. 초대받은 사람의 이름은 들어올 때 본인이 적는다. who가 있으면 이미 있는 이름표에 코드를 붙인다 */
export default function InviteDialog({ who, onClose }: { who?: string; onClose: () => void }) {
  const home = useHome(), g = useGroup(), { signed } = useView(), k = WORDS[g.kind], tag = home.members.find(m => m.id === who);
  const [me, setMe] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [login, setLogin] = useState<Next | null>(null), [done, setDone] = useState<{ name: string; code: string } | null>(null);
  const needMe = !home.me, form = needMe || !tag;
  const run = async () => {
    if (busy) return; let h = home, target = tag;
    if (needMe) { const bad = checkMember(h, me); if (bad) return setErr(bad); h = addMember(h, me, newId()); }
    if (!target && h.members.length >= MEMBER_MAX) return setErr(`한 그룹에 ${MEMBER_MAX}명까지 함께 쓸 수 있어요`);
    setErr('');
    if (g.local) {
      // 이 폰에만 있던 그룹: 이름표를 먼저 남겨 두면 로그인하고 돌아와도 이어진다
      // 로그인하다 그만둔 초대가 있으면 새로 만들지 않고 이어 쓴다
      target ??= h.members.find(m => GUEST.test(m.name)); if (!target) { h = addMember(h, guestName(h.members), newId()); target = h.members[h.members.length - 1]; } if (h !== home) act(() => h);
      if (!signed) return setLogin({ do: 'invite', who: target.id });
      setBusy(true); const bad = await shareLocal(); if (bad) { setBusy(false); return setErr(bad); }
    }
    setBusy(true); const r = target ? await codeFor(target.id) : await invite(guestName(home.members)); setBusy(false);
    if (r.err) setErr(r.err); else setDone({ name: target?.name ?? '', code: r.code as string });
  };
  const onEnter = useEnter(run);
  // 이미 있는 이름표면 물을 것이 없으니 바로 만든다
  const [auto] = useState(!form); useEffect(() => { if (auto) { const t = setTimeout(run); return () => clearTimeout(t); } }, []); // eslint-disable-line
  if (done) return <SendDialog {...done} onClose={onClose} />;
  if (login) return <LoginDialog next={login} onClose={onClose} />;
  return <Dialog title={tag && !GUEST.test(tag.name) ? `${tag.name} 초대` : '초대하기'} onClose={onClose}>
    <form onSubmit={e => { e.preventDefault(); run(); }}>
      {needMe && <><label className="f" htmlFor="v-me" style={{ marginTop: 4 }}>여기서 쓸 내 이름</label><input className="in" id="v-me" value={me} maxLength={MEMBER_NAME_MAX} placeholder={k.me} autoComplete="off" enterKeyHint="done" onChange={e => { setMe(e.target.value); setErr(''); }} onKeyDown={onEnter} /></>}
      {form && <p className="sub" style={{ marginTop: needMe ? 12 : 4 }}>초대받은 사람은 들어올 때 자기 이름을 직접 적어요.</p>}
      <p className="err" role="alert">{err}</p>
      {(form || err || busy) && <button className="btn w" style={{ marginTop: 8 }} disabled={busy}>{busy ? '코드를 만드는 중' : err && !form ? '다시 하기' : '초대 코드 만들기'}</button>}
    </form>
  </Dialog>;
}
