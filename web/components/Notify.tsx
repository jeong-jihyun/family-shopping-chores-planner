'use client';
import { useState } from 'react';
import { can, isApple, later, setPrefs, testNote, turnOff, turnOn, usePhone, type Can } from '@/lib/phone';
import { hourText, isQuiet, type Prefs } from '@/lib/push';
import { openOutside, showCode } from '@/lib/share';
import { codeFor, say, useReady, useView } from '@/lib/store';
import { WORDS } from '@/lib/kinds';
import LoginDialog from './LoginDialog';
import { Dialog, Icon } from './ui';

/** 알림을 켤 수 없는 화면에서 무엇을 하면 되는지 */
function Guide({ why, onClose }: { why: Can; onClose: () => void }) {
  const { group: g, signed } = useView(), [code, setCode] = useState(''), [err, setErr] = useState('');
  if (why === 'kakao') return <Dialog title="기본 브라우저에서 켜 주세요" onClose={onClose}><p style={{ margin: '4px 0 18px' }}>카카오톡 안에서 연 화면에서는 알림을 켤 수 없어요.</p><button type="button" className="btn w" onClick={() => openOutside(location.origin + '/settings')}>기본 브라우저에서 열기</button></Dialog>;
  if (why === 'denied') return <Dialog title="알림이 막혀 있어요" onClose={onClose}><ol className="stp">{(isApple() ? ['아이폰 설정을 열어요', '알림에서 살림당번을 찾아요', '‘알림 허용’을 켜요'] : ['주소 옆의 자물쇠나 설정 그림을 눌러요', '권한에서 알림을 찾아요', '‘허용’으로 바꾸고 이 화면을 다시 열어요']).map((t, i) => <li key={t}><i>{i + 1}</i><span>{t}</span></li>)}</ol><button type="button" className="btn w" onClick={onClose}>알겠어요</button></Dialog>;
  if (why === 'no') return <Dialog title="이 브라우저는 알림이 안 돼요" onClose={onClose}><p style={{ margin: '4px 0 18px' }}>크롬이나 삼성 인터넷에서 살림당번을 열고 켜 주세요.</p><button type="button" className="btn w" onClick={onClose}>알겠어요</button></Dialog>;
  // 아이폰의 홈 화면 앱은 사파리와 저장 공간이 달라서, 들어온 사람은 새 코드로 한 번 더 들어가야 한다
  const move = !signed && !g.local && !g.mine, steps = ['사파리 아래쪽 공유 버튼을 눌러요', '‘홈 화면에 추가’를 눌러요', signed ? '홈 화면의 살림당번을 열고 다시 로그인해요' : move ? '홈 화면의 살림당번을 열고 아래 코드로 들어가요' : '홈 화면의 살림당번을 열어요', '설정에서 폰 알림을 켜요'];
  return <Dialog title="아이폰은 먼저 이렇게 해요" onClose={onClose}><p>아이폰은 홈 화면에 추가한 앱에서만 알림을 받을 수 있어요.</p><ol className="stp">{steps.map((t, i) => <li key={t}><i>{i + 1}</i><span>{t}</span></li>)}</ol>
    {move && (code ? <><div className="code" style={{ marginBottom: 12 }}><span className="sub">{g.name}에 다시 들어가는 코드</span><b>{showCode(code)}</b></div><p className="sub" style={{ marginBottom: 14 }}>‘내 그룹’의 ‘초대 코드로 들어가기’에 적어 주세요. 들어가면 사파리에서는 이 그룹이 보이지 않아요.</p></> : <><p className="err" role="alert">{err}</p><button type="button" className="btn s w" style={{ marginBottom: 10 }} onClick={async () => { const r = await codeFor(g.me); if (r.err) setErr(r.err); else setCode(r.code as string); }}>내 코드 보기</button></>)}
    <button type="button" className="btn w" onClick={onClose}>알겠어요</button></Dialog>;
}
function useTurnOn() {
  const [why, setWhy] = useState<Can | null>(null), [busy, setBusy] = useState(false);
  const on = async () => { const c = can(); if (c !== 'ok') return setWhy(c); setBusy(true); const e = await turnOn(); setBusy(false); say(e ?? '알림을 켰어요'); };
  return { on, busy, guide: why && <Guide why={why} onClose={() => setWhy(null)} /> };
}
/** 홈에서 한 번 권한다. 닫으면 다시 묻지 않는다 */
export function NotifyAsk() {
  const ready = useReady(), p = usePhone(), { group: g } = useView(), { on, busy, guide } = useTurnOn();
  if (!ready || g.local || g.members.length < 2 || p.on || p.later || can() === 'no') return guide;
  return <><div className="panel p ask"><div className="grow"><b>폰 알림을 켤까요?</b><p className="sub">부탁이 오거나 할 일이 있을 때 알려 드려요</p></div><button type="button" className="btn m" disabled={busy} onClick={on}>{busy ? '켜는 중' : '알림 켜기'}</button><button type="button" className="back" style={{ margin: '0 -8px 0 -6px' }} aria-label="알림 권하기 닫기" onClick={() => { later(); say('설정에서 언제든 켤 수 있어요'); }}><Icon n="x" /></button></div>{guide}</>;
}
const HOURS = [...Array(24).keys()];
const Hour = ({ id, label, v, set, from = 0, to = 23, style }: { id: string; label: string; v: number; set: (n: number) => void; from?: number; to?: number; style?: React.CSSProperties }) => <select className="in" id={id} aria-label={label} value={v} style={style} onChange={e => set(Number(e.target.value))}>{HOURS.slice(from, to + 1).map(h => <option key={h} value={h}>{hourText(h)}</option>)}</select>;
export default function NotifyPanel() {
  const { on, prefs: p } = usePhone(), { groups } = useView(), { on: start, busy, guide } = useTurnOn(), [login, setLogin] = useState(false), shared = groups.filter(x => !x.meta.local), k = WORDS[shared[0]?.meta.kind ?? 'fam'];
  const set = async (x: Partial<Prefs>) => { const e = await setPrefs(x); if (e) say(e); };
  const row = (key: 'req' | 'task' | 'shop' | 'quiet', name: string, sub: string) => <label className="li"><span className="grow"><b>{name}</b><span className="sub">{sub}</span></span><input type="checkbox" role="switch" className="sw" checked={p[key]} onChange={e => set({ [key]: e.target.checked })} /></label>;
  return <><div className="hd"><h2>이 폰의 알림</h2></div>
    <div className="panel">
      {!shared.length ? <div className="li"><div className="grow"><b>폰 알림</b><span className="sub">함께 쓰는 그룹에서 받을 수 있어요. 로그인하면 바로 켤 수 있어요</span></div><button type="button" className="btn s m" onClick={() => setLogin(true)}>로그인</button></div> : <>
      <label className="li"><span className="grow"><b>폰 알림</b><span className="sub">{on ? '앱을 닫아도 알려 드려요' : busy ? '켜는 중이에요' : '지금은 꺼져 있어요'}</span></span><input type="checkbox" role="switch" className="sw" checked={on} disabled={busy} onChange={async () => { if (!on) return start(); say(await turnOff() ?? '알림을 껐어요'); }} /></label>
      {on && <>{row('req', '바꾸기 부탁', '부탁이 오거나 답이 왔을 때')}{row('task', '할 일', '내가 맡은 일만')}
        {p.task && <div className="sub2"><div className="seg" role="group" aria-label="할 일 알림을 받을 때"><button type="button" aria-pressed={p.mode === 'before'} onClick={() => set({ mode: 'before' })}>하기 30분 전</button><button type="button" aria-pressed={p.mode === 'morning'} onClick={() => set({ mode: 'morning' })}>아침에 한 번</button></div>{p.mode === 'morning' && <div className="tms"><label className="grow" htmlFor="n-h">받을 시각</label><Hour id="n-h" label="아침 알림 시각" v={p.hour} from={5} to={12} set={hour => set({ hour })} style={{ flex: '0 1 150px' }} /></div>}</div>}
        {row('shop', k.shop, '새 물건이 적히면 모아서 한 번')}{row('quiet', '조용한 시간', p.task && p.mode === 'morning' && isQuiet(p, p.hour) ? '아침 알림만 고른 시각에 보내요' : '이 시간에는 보내지 않아요')}
        {p.quiet && <div className="tms"><Hour id="n-a" label="조용한 시간 시작" v={p.q1} set={q1 => set({ q1 })} /><span>부터</span><Hour id="n-b" label="조용한 시간 끝" v={p.q2} set={q2 => set({ q2 })} /><span>까지</span></div>}</>}</>}
    </div>
    {on && shared.length > 0 && <button type="button" className="btn o w" style={{ marginTop: 14 }} onClick={async () => say(await testNote() ?? '곧 시험 알림이 와요')}>시험 알림 받아 보기</button>}
    {guide}{login && <LoginDialog next={{ do: 'none' }} onClose={() => setLogin(false)} />}</>;
}
