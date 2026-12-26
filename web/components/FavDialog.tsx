'use client';
import { useState } from 'react';
import { checkFav, cornerOf, moveFav, NAME_MAX, setFav, type Home } from '@/lib/shopping';
import { act, useHome } from '@/lib/store';
import NameInput from './NameInput';
import { Dialog, Icon, Pic } from './ui';

export default function FavDialog({ onClose }: { onClose: () => void }) {
  const home = useHome();
  const [name, setName] = useState(''), [err, setErr] = useState(''), [gone, setGone] = useState<{ name: string; favs: Home['favs'] } | null>(null);
  const add = (raw: string) => {
    const n = raw.trim(), bad = checkFav(home, n); setErr(bad ?? ''); if (bad) return;
    act(h => setFav(h, n, true)); setName(''); setGone(null);
  };
  return (
    <Dialog title="자주 사는 물건" onClose={onClose}>
      <form className="row" style={{ gap: 8, alignItems: 'flex-start', marginTop: 10 }} onSubmit={e => { e.preventDefault(); add(name); }}>
        <NameInput value={name} onChange={v => { setName(v); setErr(''); }} onPick={add} maxLength={NAME_MAX} label="등록할 물건 이름" placeholder="참기름" inline skipFavs />
        <button className="btn">등록</button>
      </form>
      <p className="err" role="alert">{err}</p>
      {gone && <div className="row sp gone" role="status"><span>{gone.name} 뺐어요</span><button type="button" className="lk" onClick={() => { act(h => ({ ...h, favs: gone.favs })); setGone(null); }}>되돌리기</button></div>}
      <div>{home.favs.map((f, i) => (
        <div className="li" key={f} style={{ gap: 8 }}><Pic k={`c${cornerOf(home, f)}`} /><b className="grow">{f}</b>
          <button type="button" className="ib" disabled={i === 0} aria-label={`${f} 위로`} onClick={() => act(h => moveFav(h, f, -1))}><Icon n="up" /></button>
          <button type="button" className="ib" disabled={i === home.favs.length - 1} aria-label={`${f} 아래로`} onClick={() => act(h => moveFav(h, f, 1))}><Icon n="down" /></button>
          <button type="button" className="ib" aria-label={`${f} 빼기`} onClick={() => { setGone({ name: f, favs: home.favs }); act(h => setFav(h, f, false)); }}><Icon n="x" /></button></div>
      ))}{!home.favs.length && <div className="empty"><b>등록한 물건이 없어요</b>위 칸에 자주 사는 물건을 적어 보세요</div>}</div>
      <button type="button" className="btn w" style={{ marginTop: 16 }} onClick={onClose}>다 했어요</button>
    </Dialog>
  );
}
