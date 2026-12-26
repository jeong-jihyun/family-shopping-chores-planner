'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon, Mag, Pic, PickMember } from '@/components/ui';
import { useEnter } from '@/components/useEnter';
import { addMember, checkMember, HOUSES, MEMBER_NAME_MAX, PACK, picOf, saveChore } from '@/lib/chores';
import { DAYS } from '@/lib/day';
import { act, newId, useHome, useReady, useToday } from '@/lib/store';
import type { Home } from '@/lib/shopping';

function Start({ first }: { first: Home }) {
  const today = useToday(), router = useRouter(), [step, setStep] = useState(0);
  const [who, setWho] = useState(first), [name, setName] = useState(''), [err, setErr] = useState('');
  const [house, setHouse] = useState<number | null>(null), [pack, setPack] = useState<string[]>([]), [owner, setOwner] = useState<Record<string, string | null>>({});
  const add = () => { const bad = checkMember(who, name); setErr(bad ?? ''); if (bad) return; setWho(addMember(who, name, newId())); setName(''); };
  const onEnter = useEnter(add), solo = who.members.length === 1, chosen = PACK.filter(p => pack.includes(p.id)), of = (id: string) => solo ? who.me : owner[id] ?? null;
  const toNext = () => { setStep(step + 1); scrollTo(0, 0); };
  /** 이름을 적고 '추가'를 안 눌렀어도 그대로 넣고 넘어간다 */
  const namesDone = () => {
    if (name.trim()) { const bad = checkMember(who, name); setErr(bad ?? ''); if (bad) return; setWho(addMember(who, name, newId())); setName(''); }
    toNext();
  };
  const count = who.members.length + (name.trim() ? 1 : 0);
  const finish = () => {
    act(h => chosen.reduce((x, p) => x.chores.some(c => c.name === p.name) ? x : saveChore(x, { name: p.name, time: p.time, min: p.min, days: Object.fromEntries(p.days.map(d => [d, of(p.id)])) }, newId(), today), { ...h, members: who.members, me: who.me }), `집안일 ${chosen.length}가지로 시작해요`, false);
    router.push('/chores');
  };
  const back = <button type="button" className="back" aria-label="뒤로" onClick={() => setStep(step - 1)}><Icon n="back" /></button>;
  return (
    <div className="nar">
      <div className="top">{step ? back : <Link className="back" href="/chores" aria-label="그만두기"><Icon n="back" /></Link>}<div className="grow"><h1>{['함께 사는 사람', '자주 하는 집안일', '누가 맡나요?'][step]}</h1><p className="sub">{step + 1} / {solo ? 2 : 3}</p></div></div>
      {step === 0 && <>
        <label className="f" htmlFor="s-name" style={{ marginTop: 0 }}>{who.members.length ? '또 누가 있나요?' : '이 폰을 쓰는 사람은 누구인가요?'}</label>
        <div className="row" style={{ gap: 8 }}><input className="in grow" id="s-name" value={name} maxLength={MEMBER_NAME_MAX} placeholder={who.members.length ? '첫째' : '아빠'} autoComplete="off" enterKeyHint="done" onChange={e => { setName(e.target.value); setErr(''); }} onKeyDown={onEnter} /><button type="button" className="btn" onClick={add}>추가</button></div>
        <p className="err" role="alert">{err}</p>
        {who.members.length > 0 && <div className="panel" style={{ marginTop: 14 }}>{who.members.map(m => <div className="li" key={m.id}><Mag m={m} /><b className="grow">{m.name}</b>{m.id === who.me ? <span className="tag">이 폰</span> : !first.members.some(x => x.id === m.id) && <button type="button" className="ib" aria-label={`${m.name} 빼기`} onClick={() => setWho({ ...who, members: who.members.filter(x => x !== m) })}><Icon n="x" /></button>}</div>)}</div>}
        <p className="sub" style={{ margin: '12px 2px 20px' }}>집에서 부르는 이름이면 돼요. 가족 폰과 연결하는 초대는 3단계에서 열려요.</p>
        <button type="button" className="btn w" disabled={!count} onClick={namesDone}>{!count ? '이름을 먼저 적어 주세요' : count === 1 ? '나 혼자 시작하기' : `${count}명으로 다음`}</button>
      </>}
      {step === 1 && <>
        <div className="f" style={{ marginTop: 0 }}>어떤 집인가요?</div>
        <div className="pick">{HOUSES.map((h, i) => <button type="button" key={h.name} aria-pressed={house === i} onClick={() => { setHouse(i); setPack(h.pack); }}>{h.name}</button>)}</div>
        <div className="f" style={{ marginTop: 24 }}>넣을 집안일</div>
        <div className="panel">{PACK.map(p => <label className="li" key={p.id} style={{ cursor: 'pointer' }}><Pic k={picOf(p.name)} /><div className="grow"><b>{p.name}</b><span className="sub">{p.days.length === 7 ? '매일' : p.days.map(d => DAYS[d]).join('·')}, 약 {p.min}분</span></div><input type="checkbox" className="sw" checked={pack.includes(p.id)} onChange={e => setPack(e.target.checked ? [...pack, p.id] : pack.filter(x => x !== p.id))} /></label>)}</div>
        <p className="sub" style={{ margin: '12px 2px 20px' }}>요일과 시각은 나중에 바꿀 수 있고, 없는 집안일도 추가할 수 있어요.</p>
        <button type="button" className="btn w" disabled={!pack.length} onClick={solo ? finish : toNext}>{!pack.length ? '하나 이상 골라 주세요' : solo ? `${pack.length}가지로 시작하기` : '다음'}</button>
      </>}
      {step === 2 && <>
        <p style={{ marginBottom: 14 }}>주로 맡을 사람을 골라 주세요. 요일마다 다르게는 나중에 정할 수 있어요.</p>
        {chosen.map(p => <div className="panel p" key={p.id} style={{ marginBottom: 12 }}><div className="row" style={{ marginBottom: 12 }}><Pic k={picOf(p.name)} /><b>{p.name}</b></div><PickMember label={`${p.name} 담당`} members={who.members} value={of(p.id)} none="아직 안 정함" onPick={id => setOwner({ ...owner, [p.id]: id })} /></div>)}
        <button type="button" className="btn w" style={{ marginTop: 8 }} onClick={finish}>{chosen.length}가지로 시작하기</button>
      </>}
    </div>
  );
}
export default function Page() { const home = useHome(), ready = useReady(); return ready ? <Start first={home} /> : null; }
