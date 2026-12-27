'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon, Mag, Pic, PickMember } from '@/components/ui';
import { useEnter } from '@/components/useEnter';
import { addMember, checkMember, HOUSES, MEMBER_NAME_MAX, picOf, saveChore } from '@/lib/chores';
import { DAYS } from '@/lib/day';
import { PACKS, WORDS } from '@/lib/kinds';
import { act, invite, newId, removePerson, say, useGroup, useHome, useReady, useToday } from '@/lib/store';
import type { Home } from '@/lib/shopping';

function Start({ first }: { first: Home }) {
  const g = useGroup(), k = WORDS[g.kind], PACK = PACKS[g.kind], today = useToday(), router = useRouter(), [step, setStep] = useState(0);
  const [draft, setWho] = useState(first), [name, setName] = useState(''), [err, setErr] = useState('');
  const [house, setHouse] = useState<number | null>(null), [pack, setPack] = useState<string[]>([]), [owner, setOwner] = useState<Record<string, string | null>>({});
  // 함께 쓰는 그룹의 이름표는 서버에 바로 만든다(초대는 나중에 해도 된다)
  const who = g.local ? draft : first, [busy, setBusy] = useState(false);
  const add = async (): Promise<boolean> => {
    const bad = checkMember(who, name); setErr(bad ?? ''); if (bad || busy) return false;
    if (g.local) setWho(addMember(who, name, newId())); else { setBusy(true); const r = await invite(name.trim(), false); setBusy(false); if (r.err) { setErr(r.err); return false; } }
    setName(''); return true;
  };
  const onEnter = useEnter(() => { add(); }), solo = who.members.length === 1, chosen = PACK.filter(p => pack.includes(p.id)), of = (id: string) => solo ? who.me : owner[id] ?? null;
  const toNext = () => { setStep(step + 1); scrollTo(0, 0); };
  /** 이름을 적고 '추가'를 안 눌렀어도 그대로 넣고 넘어간다 */
  const namesDone = async () => { if (!name.trim() || await add()) toNext(); };
  const drop = async (id: string) => { if (g.local) return setWho({ ...who, members: who.members.filter(x => x.id !== id) }); const r = await removePerson(id); if (r.err) say(r.err); };
  const count = who.members.length + (name.trim() ? 1 : 0);
  const finish = () => {
    act(h => chosen.reduce((x, p) => x.chores.some(c => c.name === p.name) ? x : saveChore(x, { name: p.name, time: p.time, min: p.min, days: Object.fromEntries(p.days.map(d => [d, of(p.id)])) }, newId(), today), g.local ? { ...h, members: who.members, me: who.me } : h), `${k.task} ${chosen.length}가지로 시작해요`, false);
    router.push('/chores');
  };
  const back = <button type="button" className="back" aria-label="뒤로" onClick={() => setStep(step - 1)}><Icon n="back" /></button>;
  return (
    <div className="nar">
      <div className="top">{step ? back : <Link className="back" href="/chores" aria-label="그만두기"><Icon n="back" /></Link>}<div className="grow"><h1>{[g.kind === 'fam' ? '함께 사는 사람' : '함께하는 사람', `자주 하는 ${k.task}`, '누가 맡나요?'][step]}</h1><p className="sub">{step + 1} / {solo ? 2 : 3}</p></div></div>
      {step === 0 && <>
        <label className="f" htmlFor="s-name" style={{ marginTop: 0 }}>{who.members.length ? '또 누가 있나요?' : '이 폰을 쓰는 사람은 누구인가요?'}</label>
        <div className="row" style={{ gap: 8 }}><input className="in grow" id="s-name" value={name} maxLength={MEMBER_NAME_MAX} placeholder={who.members.length ? k.who : k.me} autoComplete="off" enterKeyHint="done" onChange={e => { setName(e.target.value); setErr(''); }} onKeyDown={onEnter} /><button type="button" className="btn" disabled={busy} onClick={() => add()}>추가</button></div>
        <p className="err" role="alert">{err}</p>
        {who.members.length > 0 && <div className="panel" style={{ marginTop: 14 }}>{who.members.map(m => <div className="li" key={m.id}><Mag m={m} /><b className="grow">{m.name}</b>{m.id === who.me ? <span className="tag">이 폰</span> : (g.local ? !first.members.some(x => x.id === m.id) : !g.members.find(x => x.id === m.id)?.on) && <button type="button" className="ib" aria-label={`${m.name} 빼기`} onClick={() => drop(m.id)}><Icon n="x" /></button>}</div>)}</div>}
        <p className="sub" style={{ margin: '12px 2px 20px' }}>평소 부르는 이름이면 돼요. 초대는 나중에 사람 메뉴에서 보낼 수 있어요.</p>
        <button type="button" className="btn w" disabled={!count || busy} onClick={namesDone}>{!count ? '이름을 먼저 적어 주세요' : count === 1 ? '나 혼자 시작하기' : `${count}명으로 다음`}</button>
      </>}
      {step === 1 && <>
        {g.kind === 'fam' && <><div className="f" style={{ marginTop: 0 }}>어떤 집인가요?</div>
        <div className="pick">{HOUSES.map((h, i) => <button type="button" key={h.name} aria-pressed={house === i} onClick={() => { setHouse(i); setPack(h.pack); }}>{h.name}</button>)}</div></>}
        <div className="f" style={{ marginTop: 24 }}>넣을 {k.task}</div>
        <div className="panel">{PACK.map(p => <label className="li" key={p.id} style={{ cursor: 'pointer' }}><Pic k={picOf(p.name)} /><div className="grow"><b>{p.name}</b><span className="sub">{p.days.length === 7 ? '매일' : p.days.map(d => DAYS[d]).join('·')}, 약 {p.min}분</span></div><input type="checkbox" className="sw" checked={pack.includes(p.id)} onChange={e => setPack(e.target.checked ? [...pack, p.id] : pack.filter(x => x !== p.id))} /></label>)}</div>
        <p className="sub" style={{ margin: '12px 2px 20px' }}>요일과 시각은 나중에 바꿀 수 있고, 없는 것도 추가할 수 있어요.</p>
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
