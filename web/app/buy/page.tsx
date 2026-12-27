'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { until } from '@/components/BuyDialog';
import { Check, Pic } from '@/components/ui';
import { MSG, rpc } from '@/lib/api';
import { jo } from '@/lib/ko';
import { WORDS, type Kind } from '@/lib/kinds';
import { CORNERS } from '@/lib/shopping';
import { useReady } from '@/lib/store';

type Row = { id: string; name: string; qty: number; memo: string | null; corner: number; done: boolean };
type List = { from: string; kind: Kind; exp: string; items: Row[] };
/** 부탁받은 사람이 보는 목록. 담은 것만 체크할 수 있다 */
export default function Buy() {
  const ready = useReady(), [list, setList] = useState<List | null>(null), [shut, setShut] = useState(false), [net, setNet] = useState(false), busy = useRef(0);
  const token = ready ? new URLSearchParams(location.search).get('c') ?? '' : '';
  const take = useCallback(async (fn: string, args: object) => { const n = ++busy.current; try { const r = await rpc(fn, { p_token: token, ...args }); if (n !== busy.current) return; setNet(false); if (r.err) return setShut(true); setList(r as unknown as List); } catch { if (n === busy.current) setNet(true); throw Error('net'); } }, [token]);
  useEffect(() => { if (!ready || shut) return; const go = () => { if (document.visibilityState === 'visible') take('salim_buy', {}).catch(() => {}); }; go(); const t = setInterval(go, 8000); document.addEventListener('visibilitychange', go); addEventListener('online', go); return () => { clearInterval(t); document.removeEventListener('visibilitychange', go); removeEventListener('online', go); }; }, [ready, shut, take]);
  const flip = (x: Row) => { const set = (on: boolean) => setList(l => l && { ...l, items: l.items.map(i => (i.id === x.id ? { ...i, done: on } : i)) }); set(!x.done); take('salim_buy_check', { p_item: x.id, p_on: !x.done }).catch(() => set(x.done)); };
  if (shut) return <div className="nar"><div className="gst"><h1>부탁 링크가 닫혔어요</h1><p>24시간이 지났거나 보낸 사람이 닫았어요. 필요하면 링크를 다시 보내 달라고 해 주세요.</p></div></div>;
  if (!list) return <div className="nar"><p className="sub" role="status">{net ? MSG.net : '목록을 불러오고 있어요'}</p></div>;
  const k = WORDS[list.kind], n = list.items.filter(x => !x.done).length;
  return <div className="nar mart">
    {net && <div className="net" role="status">인터넷이 끊겼어요. 연결되면 다시 눌러 주세요</div>}
    <div className="gst"><h1>{jo(list.from || '보낸 사람', '이', '가')} {jo(k.shop, '을', '를')} 부탁했어요</h1><p role="status">{n ? `${n}가지 남았어요. 담은 물건을 눌러 주세요` : list.items.length ? '모두 담았어요. 고마워요!' : '아직 적은 물건이 없어요'}</p></div>
    {CORNERS.map((c, i) => { const r = list.items.filter(x => x.corner === i).sort((a, b) => Number(a.done) - Number(b.done)); return r.length > 0 && <section key={c}><h2 className="row" style={{ gap: 10 }}><Pic k={`c${i}`} />{c}</h2><div className="panel">{r.map(x => <div key={x.id} className={`li${x.done ? ' d' : ''}`} style={{ cursor: 'pointer' }} onClick={e => { if (!(e.target as Element).closest('button')) flip(x); }}><Check on={x.done} label={x.done ? `${x.name} 담음 취소` : `${x.name} 담음`} onClick={() => flip(x)} /><div className="grow"><b>{x.name}</b>{x.memo && <span style={{ color: 'var(--mute)' }}>{x.memo}</span>}</div><b style={{ flex: 'none' }}>{x.qty}개</b></div>)}</div></section>; })}
    <p className="sub" style={{ marginTop: 18, textAlign: 'center' }}>{until(list.exp)}까지 볼 수 있어요</p>
  </div>;
}
