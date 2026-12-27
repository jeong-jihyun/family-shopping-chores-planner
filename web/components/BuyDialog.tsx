'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { buyText, copy, smsLink } from '@/lib/share';
import { left } from '@/lib/shopping';
import { WORDS } from '@/lib/kinds';
import { openLink, useHome, useView } from '@/lib/store';
import LoginDialog from './LoginDialog';
import { Dialog } from './ui';

/** '내일 오후 8:30' */
export const until = (exp: string) => { const d = new Date(exp), t = d.toDateString() === new Date().toDateString() ? '오늘' : '내일'; return `${t} ${d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })}`; };
/** 가족이 아니어도 링크로 목록을 보고 체크할 수 있게 부탁한다 */
export default function BuyDialog({ onClose }: { onClose: () => void }) {
  const home = useHome(), { group: g, signed } = useView(), router = useRouter(), k = WORDS[g.kind], [login, setLogin] = useState(false), [err, setErr] = useState(''), [tip, setTip] = useState(''), n = left(home).length;
  const make = async () => { setErr(''); const r = await openLink(); if (r.err) setErr(r.err); };
  useEffect(() => { if (!g.local && !g.link) { const t = setTimeout(make); return () => clearTimeout(t); } }, []); // eslint-disable-line
  if (login) return <LoginDialog next={{ do: 'none' }} onClose={onClose} />;
  if (g.local) return <Dialog title={`${k.shop} 부탁하기`} onClose={onClose}><p style={{ margin: '4px 0 18px' }}>목록을 서버에 저장해야 다른 사람이 볼 수 있어요. {signed ? '저장한 뒤 다시 눌러 주세요.' : '로그인하면 적어 둔 그대로 저장돼요.'}</p><button type="button" className="btn w" onClick={() => signed ? router.push('/auth?save=1') : setLogin(true)}>{signed ? '서버에 저장' : '로그인'}</button></Dialog>;
  const text = g.link ? buyText(home.members.find(m => m.id === home.me)?.name ?? '', k.shop, n, g.link.t) : '';
  const send = async () => { if (navigator.share) try { await navigator.share({ text }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } setTip(await copy(text) ? '부탁 글을 복사했어요. 대화방에 붙여 넣어 주세요' : '부탁 글을 길게 눌러 복사해 주세요'); };
  return <Dialog title={`${k.shop} 부탁하기`} onClose={onClose}>
    <p>받은 사람은 설치나 로그인 없이 목록을 보고, 담은 것을 체크할 수 있어요.</p>
    {g.link ? <><div className="msg"><span className="sub">이렇게 보내져요</span><p style={{ whiteSpace: 'pre-line' }}>{text}</p></div><div role="status">{tip && <p className="tip">{tip}</p>}</div>
      <div style={{ display: 'grid', gap: 10 }}><button type="button" className="btn ka" onClick={send}>카카오톡으로 보내기</button><div className="row"><a className="btn o grow" href={smsLink(text)}>문자로 보내기</a><button type="button" className="btn o grow" onClick={async () => setTip(await copy(text) ? '복사했어요' : '부탁 글을 길게 눌러 복사해 주세요')}>복사</button></div></div>
      <p className="sub" style={{ marginTop: 12 }}>{until(g.link.exp)}에 닫혀요. 받은 사람은 물건을 바꾸거나 지울 수 없어요.</p></>
      : <><p className="err" role="alert">{err}</p>{err ? <button type="button" className="btn w" onClick={make}>다시 하기</button> : <p className="sub" role="status">링크를 만들고 있어요</p>}</>}
  </Dialog>;
}
