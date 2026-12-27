'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MEMBER_NAME_MAX } from '@/lib/chores';
import { jo } from '@/lib/ko';
import { KINDS, WORDS, type Kind } from '@/lib/kinds';
import { cleanCode } from '@/lib/share';
import { createGroup, peek, say, useView, type NewGroup } from '@/lib/store';
import LoginDialog from './LoginDialog';
import { Dialog, KindPic } from './ui';
import { useEnter } from './useEnter';

/** 쓸 기능 켜고 끄기. 하나는 켜 두어야 한다 */
export function Uses({ kind, shop, task, onChange, disabled }: { kind: Kind; shop: boolean; task: boolean; onChange: (p: { shop?: boolean; task?: boolean }) => void; disabled?: boolean }) {
  const k = WORDS[kind];
  return <div className="panel">{([['shop', k.shop, k.shopSub, shop], ['task', k.task, k.taskSub, task]] as const).map(([id, n, s, on]) => <label className="li" key={id}><span className="grow"><b>{n}</b><span className="sub">{s}</span></span><input type="checkbox" role="switch" className="sw" checked={on} disabled={disabled} onChange={e => onChange({ [id]: e.target.checked })} /></label>)}</div>;
}
export default function GroupDialog({ onClose }: { onClose: () => void }) {
  const { signed } = useView(), router = useRouter(), [d, setD] = useState<NewGroup | null>(null), [err, setErr] = useState(''), [login, setLogin] = useState(false), [busy, setBusy] = useState(false);
  const make = async () => {
    if (!d || busy) return; const g = { ...d, name: d.name.trim(), me: d.me.trim() }, bad = !g.name ? '그룹 이름을 적어 주세요' : !g.me ? '여기서 쓸 내 이름을 적어 주세요' : !g.shop && !g.task ? '기능을 하나 이상 켜 주세요' : ''; setErr(bad); if (bad) return;
    setD(g); if (!signed) return setLogin(true);
    setBusy(true); const e = await createGroup(g); setBusy(false); if (e) return setErr(e); say(`${jo(g.name, '을', '를')} 만들었어요`); router.push('/');
  };
  const onEnter = useEnter(make);
  if (login && d) return <LoginDialog next={{ do: 'new', group: d }} onClose={() => setLogin(false)} />;
  if (!d) return <Dialog title="어떤 그룹인가요?" onClose={onClose}><div className="pick kinds">{KINDS.map(k => <button type="button" key={k} onClick={() => setD({ kind: k, name: '', me: '', shop: true, task: true })}><KindPic k={k} /><span>{WORDS[k].n}<small>{WORDS[k].shop}, {WORDS[k].task}</small></span></button>)}</div></Dialog>;
  const k = WORDS[d.kind], set = (p: Partial<NewGroup>) => { setD({ ...d, ...p }); setErr(''); };
  return <Dialog title={`${k.n} 그룹 만들기`} onClose={onClose}><form onSubmit={e => { e.preventDefault(); make(); }}>
    <label className="f" htmlFor="g-name">그룹 이름</label><input className="in" id="g-name" value={d.name} maxLength={10} placeholder={k.name} autoComplete="off" onChange={e => set({ name: e.target.value })} onKeyDown={onEnter} />
    <label className="f" htmlFor="g-me">여기서 쓸 내 이름</label><input className="in" id="g-me" value={d.me} maxLength={MEMBER_NAME_MAX} placeholder={k.me} autoComplete="off" onChange={e => set({ me: e.target.value })} onKeyDown={onEnter} />
    <div className="f">쓸 기능</div><Uses {...d} onChange={set} />
    <p className="err" role="alert">{err}</p><button className="btn w" style={{ marginTop: 8 }} disabled={busy}>{busy ? '만드는 중' : '그룹 만들기'}</button>
  </form></Dialog>;
}
export function CodeForm() {
  const router = useRouter(), [v, setV] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async () => {
    const c = cleanCode(v); if (busy) return; if (c.length !== 6) return setErr(c ? '코드는 6자리예요' : '받은 코드를 적어 주세요');
    setBusy(true); const r = await peek(c); setBusy(false); if ('err' in r) return setErr(r.err); router.push(`/join?c=${c}`);
  };
  const onEnter = useEnter(go);
  return <form onSubmit={e => { e.preventDefault(); go(); }}><label className="f" htmlFor="j-code" style={{ marginTop: 4 }}>받은 코드 6자리</label><input className="in cd" id="j-code" value={v} maxLength={9} placeholder="K7P-2MQ" autoComplete="off" autoCapitalize="characters" enterKeyHint="done" onChange={e => { setV(e.target.value); setErr(''); }} onKeyDown={onEnter} /><p className="err" role="alert">{err}</p><button className="btn w" style={{ marginTop: 8 }} disabled={busy}>확인</button></form>;
}
