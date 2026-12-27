'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Dialog, Icon, Mag, Pic } from '@/components/ui';
import AddDialog from '@/components/AddDialog';
import Wheel from '@/components/Wheel';
import { CHORE_NAME_MAX, GUEST, picOf, tasksOn } from '@/lib/chores';
import { WORDS, type Kind } from '@/lib/kinds';
import { jo } from '@/lib/ko';
import { checkJob, landing, pickOne, putJob } from '@/lib/roulette';
import { act, newId, useGroup, useHome, useReady, useToday } from '@/lib/store';

const EX: Record<Kind, string> = { fam: '베란다 청소', work: '간식 사 오기', friend: '운전하기', meet: '짐 들기' };
export default function Spin() {
  const home = useHome(), ready = useReady(), today = useToday(), kind = useGroup().kind, k = WORDS[kind], router = useRouter(), timer = useRef<ReturnType<typeof setTimeout>>(undefined), res = useRef<HTMLDivElement>(null);
  const [job, setJob] = useState(''), [pick, setPick] = useState<Record<string, boolean>>({}), [ask, setAsk] = useState(false), [add, setAdd] = useState(false), [err, setErr] = useState('');
  // 도는 동안 다른 폰에서 이름표가 바뀌어도 원판이 흔들리지 않게, 돌릴 때의 사람을 붙잡아 둔다
  const [spin, setSpin] = useState<{ on: typeof home.members; win: number; done: boolean } | null>(null), [rot, setRot] = useState(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (spin?.done) res.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }, [spin?.done]);
  if (!ready || !today) return null;
  const on = spin?.on ?? home.members.filter(m => pick[m.id] ?? !GUEST.test(m.name)), busy = !!spin && !spin.done, winner = spin?.done ? spin.on[spin.win] : null, gone = winner && !home.members.some(m => m.id === winner.id);
  const names = [...new Set([...tasksOn(home, today).filter(t => !t.mark).map(t => t.name), ...home.chores.map(c => c.name)])];
  const choose = (v: string) => { const e = checkJob(v); setErr(e ?? ''); if (e) return; setJob(v.trim()); setAsk(false); setSpin(null); };
  const go = () => {
    if (!job) return setAsk(true);
    const win = pickOne(on.length), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    setSpin({ on, win, done: false }); setRot(r => landing(r, win, on.length, Math.random() * 2 - 1)); scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    clearTimeout(timer.current); timer.current = setTimeout(() => setSpin(s => s && { ...s, done: true }), still ? 0 : 4300);
  };
  const put = () => { const w = winner!; act(h => putJob(h, job, w.id, today, newId()), `${w.name}의 오늘 할 일에 넣었어요`); router.push(w.id === home.me ? '/' : '/chores'); };
  return (
    <div className="rl">
      <div className="top"><Link className="back" href="/chores" aria-label="그만두기"><Icon n="back" /></Link><h1>누가 할까요?</h1></div>
      <div className="g">
        <button type="button" className={`job${job ? '' : ' no'}`} disabled={busy} onClick={() => { setErr(''); setAsk(true); }}><Pic k={picOf(job)} /><span className="grow"><span className="sub">뽑을 일</span><b>{job || '눌러서 정해 주세요'}</b></span><Icon n="pen" /></button>
        <Wheel on={on} rot={rot} win={spin?.done ? spin.win : null} />
        <div role="status" aria-live="polite" className="res" ref={res} style={{ display: winner ? undefined : 'none' }}>{winner && <div className={`win m${winner.color}`}><Mag m={winner} size="b" /><div className="grow"><b>{jo(winner.name, '이', '가')} 뽑혔어요</b><p>{gone ? '그사이 그룹에서 나갔어요. 다시 돌려 주세요' : `${jo(job, '을', '를')} 맡아요`}</p></div></div>}</div>
        {!winner && <div className="rc"><h2>함께 뽑을 사람</h2>
          {home.members.length < 2 ? <div style={{ padding: '0 8px 4px' }}><p style={{ marginBottom: 12 }}>두 명부터 뽑을 수 있어요. 사람을 먼저 더해 주세요.</p><button type="button" className="btn s w" onClick={() => setAdd(true)}>사람 더하기</button></div>
          : <div className="pp">{home.members.map(m => { const yes = on.some(x => x.id === m.id); return <button type="button" key={m.id} aria-pressed={yes} disabled={busy} onClick={() => setPick(o => ({ ...o, [m.id]: !yes }))}><span className="pk"><Mag m={m} />{yes && <i><Icon n="ok" /></i>}</span>{m.name}</button>; })}</div>}</div>}
        {home.members.length > 1 && <div className="gos">{winner ? <>{!gone && <button type="button" className="btn go w" onClick={put}>{winner.name}의 오늘 할 일로 넣기</button>}<button type="button" className="btn o w" onClick={go}>다시 돌리기</button></>
          : <button type="button" className="btn go w" disabled={busy || on.length < 2} onClick={go}>{busy ? '돌아가는 중' : on.length < 2 ? '두 명 이상 골라 주세요' : '돌리기'}</button>}</div>}
      </div>
      {add && <AddDialog onClose={() => setAdd(false)} />}
      {ask && <Dialog title="뽑을 일" onClose={() => setAsk(false)}>
        <form onSubmit={e => { e.preventDefault(); choose(String(new FormData(e.currentTarget).get('job') ?? '')); }}>
          <label className="f" htmlFor="r-job" style={{ marginTop: 4 }}>새로 적기</label>
          <div className="row"><input className="in grow" id="r-job" name="job" maxLength={CHORE_NAME_MAX} defaultValue={job} placeholder={EX[kind]} autoComplete="off" enterKeyHint="done" onChange={() => setErr('')} /><button className="btn">정하기</button></div>
          <p className="err" role="alert">{err}</p>
        </form>
        {names.length > 0 && <><div className="f">{k.task} 목록에서 고르기</div><div className="chips wrap">{names.map(n => <button type="button" key={n} className="chip" aria-pressed={job === n} onClick={() => choose(n)}>{n}</button>)}</div></>}
      </Dialog>}
    </div>
  );
}
