'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Dialog, Icon, Mag, Pic } from '@/components/ui';
import AddDialog from '@/components/AddDialog';
import { Cards, GameTabs, Ladder, Machine } from '@/components/Games';
import Wheel from '@/components/Wheel';
import { CHORE_NAME_MAX, GUEST, picOf, tasksOn } from '@/lib/chores';
import { deal, flip, flipAll, GAMES, ladder, winnerOf, type Deck, type Game, type LadderMap } from '@/lib/games';
import { WORDS, type Kind } from '@/lib/kinds';
import { jo } from '@/lib/ko';
import { checkJob, landing, pickOne, putJob } from '@/lib/roulette';
import { act, newId, useGroup, useHome, useReady, useToday } from '@/lib/store';

const EX: Record<Kind, string> = { fam: '베란다 청소', work: '간식 사 오기', friend: '운전하기', meet: '짐 들기' };
export default function Spin() {
  const home = useHome(), ready = useReady(), today = useToday(), kind = useGroup().kind, k = WORDS[kind], router = useRouter(), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [job, setJob] = useState(''), [pick, setPick] = useState<Record<string, boolean>>({}), [ask, setAsk] = useState(false), [add, setAdd] = useState(false), [err, setErr] = useState('');
  // 뽑는 동안 다른 폰에서 이름표가 바뀌어도 그림이 흔들리지 않게, 시작할 때의 사람을 붙잡아 둔다. win이 null이면 카드를 고르는 중
  const [game, setGame] = useState<Game>('wheel'), [play, setPlay] = useState<{ on: typeof home.members; win: number | null; done: boolean; map?: LadderMap; deck?: Deck; drop?: boolean } | null>(null), [rot, setRot] = useState(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!ready || !today) return null;
  const on = play?.on ?? home.members.filter(m => pick[m.id] ?? !GUEST.test(m.name)), done = !!play?.done, turn = play && play.win === null ? play.on[play.deck!.by] : null, busy = !!play && !done && !turn, open = busy && !!play?.deck, winner = done ? play!.on[play!.win!] : null, gone = winner && !home.members.some(m => m.id === winner.id);
  const names = [...new Set([...tasksOn(home, today).filter(t => !t.mark).map(t => t.name), ...home.chores.map(c => c.name)])];
  const choose = (v: string) => { const e = checkJob(v); setErr(e ?? ''); if (e) return; setJob(v.trim()); setAsk(false); setPlay(null); };
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches, up = () => scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' });
  const later = (ms: number, run: () => void) => { clearTimeout(timer.current); timer.current = setTimeout(run, still() ? 0 : ms); }, end = () => { setPlay(p => p && { ...p, done: true }); up(); };
  const go = () => {
    if (!job) return setAsk(true);
    up(); if (game === 'card') return setPlay({ on, win: null, done: false, deck: deal(on.length) });
    const win = pickOne(on.length); setPlay({ on, win, done: false, map: game === 'ladder' ? ladder(on.length, win) : undefined });
    if (game === 'wheel') { setRot(r => landing(r, win, on.length, Math.random() * 2 - 1)); later(4300, end); }
    else if (game === 'ladder') later(3900, end);
    else later(1700, () => { setPlay(p => p && { ...p, drop: true }); later(1000, end); });
  };
  const turnCards = (next: Deck) => { const win = winnerOf(next); setPlay(p => p && { ...p, deck: next, win }); if (win !== null) later(900, end); };
  const put = () => { const w = winner!; act(h => putJob(h, job, w.id, today, newId()), `${w.name}의 오늘 할 일에 넣었어요`); router.push(w.id === home.me ? '/' : '/chores'); };
  return (
    <div className="rl">
      <div className="top"><Link className="back" href="/chores" aria-label="그만두기"><Icon n="back" /></Link><h1>누가 할까요?</h1></div>
      <GameTabs game={game} disabled={busy} onPick={g => { setGame(g); setPlay(null); }} />
      <div className="g">
        <div role="status" aria-live="polite" className="res" style={{ display: winner || turn || open ? undefined : 'none' }}>{winner ? <div className={`win m${winner.color}`}><Mag m={winner} size="b" /><div className="grow"><b>{jo(winner.name, '이', '가')} 뽑혔어요</b><p>{gone ? '그사이 그룹에서 나갔어요. 다시 뽑아 주세요' : `${jo(job, '을', '를')} 맡아요`}</p></div></div>
          : turn && <div className={`win m${turn.color}`}><Mag m={turn} size="b" /><div className="grow"><b>{turn.name} 차례예요</b><p>카드를 한 장 골라 주세요</p></div></div>}{open && <div className="win mx"><Mag m={null} size="b" /><div className="grow"><b>누가 뽑았을까요?</b><p>카드를 뒤집는 중이에요</p></div></div>}</div>
        {!winner && !turn && !open && <button type="button" className={`job${job ? '' : ' no'}`} disabled={busy} onClick={() => { setErr(''); setAsk(true); }}><Pic k={picOf(job)} /><span className="grow"><span className="sub">뽑을 일</span><b>{job || '눌러서 정해 주세요'}</b></span><Icon n="pen" /></button>}
        <div className="stage">{game === 'wheel' ? <Wheel on={on} rot={rot} win={done ? play!.win : null} /> : game === 'ladder' ? <Ladder on={on} map={play?.map ?? null} win={play?.win ?? null} done={done} /> : game === 'card' ? <Cards on={on} deck={play?.deck ?? null} done={done} onFlip={i => turnCards(flip(play!.deck!, i))} /> : <Machine on={on} busy={busy} out={play?.drop ? play.win : null} />}</div>
        {!winner && !turn && !open && <div className="rc"><h2>함께 뽑을 사람</h2>
          {home.members.length < 2 ? <div style={{ padding: '0 8px 4px' }}><p style={{ marginBottom: 12 }}>두 명부터 뽑을 수 있어요. 사람을 먼저 더해 주세요.</p><button type="button" className="btn s w" onClick={() => setAdd(true)}>사람 더하기</button></div>
          : <div className="pp">{home.members.map(m => { const yes = on.some(x => x.id === m.id); return <button type="button" key={m.id} aria-pressed={yes} disabled={busy} onClick={() => setPick(o => ({ ...o, [m.id]: !yes }))}><span className="pk"><Mag m={m} />{yes && <i><Icon n="ok" /></i>}</span>{m.name}</button>; })}</div>}</div>}
        {home.members.length > 1 && <div className="gos">{winner ? <>{!gone && <button type="button" className="btn go w" onClick={put}>{winner.name}의 오늘 할 일로 넣기</button>}<button type="button" className="btn o w" onClick={go}>다시 뽑기</button></>
          : turn ? <button type="button" className="btn o w" onClick={() => turnCards(flipAll(play!.deck!))}>남은 카드 한꺼번에 뒤집기</button>
          : <button type="button" className="btn go w" disabled={busy || on.length < 2} onClick={go}>{busy ? '뽑는 중' : on.length < 2 ? '두 명 이상 골라 주세요' : GAMES[game][1]}</button>}</div>}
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
