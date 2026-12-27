'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Check, Icon, Pic } from '@/components/ui';
import { dayKey } from '@/lib/day';
import { clearDone, CORNERS, left, toggleItem } from '@/lib/shopping';
import { WORDS } from '@/lib/kinds';
import { act, useGroup, useHome, useReady } from '@/lib/store';

/** 장 보는 동안 화면이 꺼지지 않게 한다. 지원하지 않는 폰에서는 조용히 넘어간다 */
function useAwake() {
  const lock = useRef<WakeLockSentinel | null>(null);
  useEffect(() => {
    let off = false;
    const ask = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try { const l = await navigator.wakeLock.request('screen'); if (off) l.release(); else lock.current = l; } catch { /* 절전 모드 등 */ }
    };
    ask(); document.addEventListener('visibilitychange', ask);
    return () => { off = true; document.removeEventListener('visibilitychange', ask); lock.current?.release().catch(() => {}); };
  }, []);
}
export default function Mart() {
  const home = useHome(), ready = useReady(), router = useRouter();
  const k = WORDS[useGroup().kind];
  useAwake();
  const n = left(home).length, done = home.items.length - n;
  return (
    <div className="nar mart">
      <div className="top"><Link className="back" href="/shopping" aria-label={`${k.shop} 목록으로 돌아가기`}><Icon n="back" /></Link><div className="grow"><h1>{k.place}</h1><p className="sub">{!ready ? '\u00a0' : n ? `${n}개 남았어요` : done ? '모두 담았어요' : '적어 둔 물건이 없어요'}</p></div></div>
      {ready && CORNERS.map((c, i) => {
        const r = home.items.filter(x => x.corner === i).sort((a, b) => Number(a.done) - Number(b.done));
        return r.length > 0 && <section key={c}><h2 className="row" style={{ gap: 10 }}><Pic k={`c${i}`} />{c}</h2><div className="panel">{r.map(x => {
          const flip = () => act(h => toggleItem(h, x.id, dayKey()));
          return <div key={x.id} className={`li${x.done ? ' d' : ''}`} style={{ cursor: 'pointer' }} onClick={e => { if (!(e.target as Element).closest('button')) flip(); }}>
            <Check on={x.done} label={x.done ? `${x.name} 담음 취소` : `${x.name} 담음`} onClick={flip} />
            <div className="grow"><b>{x.name}</b>{x.memo && <span style={{ color: 'var(--mute)' }}>{x.memo}</span>}</div><b style={{ flex: 'none' }}>{x.qty}개</b></div>;
        })}</div></section>;
      })}
      {ready && !home.items.length && <div className="empty"><b>적어 둔 물건이 없어요</b>목록에 먼저 적어 주세요</div>}
      {ready && <button type="button" className="btn w" style={{ marginTop: 20 }} onClick={() => { if (done) act(clearDone, n ? `담은 ${done}개를 정리했어요. ${n}개는 목록에 남겨 뒀어요` : `담은 물건 ${done}개를 정리했어요`); router.push('/shopping'); }}>{done ? `${k.shop} 마치기` : '목록으로 돌아가기'}</button>}
    </div>
  );
}
