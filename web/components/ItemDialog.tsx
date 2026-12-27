'use client';
import { useState } from 'react';
import { addItem, checkInput, checkFav, cornerOf, CORNERS, editItem, MEMO_MAX, NAME_MAX, setFav, type Item } from '@/lib/shopping';
import { WORDS } from '@/lib/kinds';
import { act, newId, say, useGroup, useHome } from '@/lib/store';
import NameInput from './NameInput';
import { Dialog } from './ui';

export default function ItemDialog({ item, onClose }: { item: Item | null; onClose: () => void }) {
  const home = useHome(), k = WORDS[useGroup().kind];
  const [err, setErr] = useState('');
  const [name, setName] = useState(item?.name ?? '');
  const [corner, setCorner] = useState<number | null>(item?.corner ?? null);
  const [fav, setF] = useState(item ? home.favs.includes(item.name) : false);
  const auto = cornerOf(home, name.trim());
  return (
    <Dialog title={item ? '물건 고치기' : `${k.shop} 추가`} onClose={onClose}>
      <form onSubmit={e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget), qty = Number(f.get('qty')), memo = String(f.get('memo')).trim(), n = name.trim();
        const bad = checkInput(n, qty); const full = fav && !home.favs.includes(n) && !(item && home.favs.includes(item.name)) ? checkFav(home, n) : null; setErr(bad ?? full ?? ''); if (bad || full) return;
        const c = corner ?? auto;
        if (item) act(h => { let x = editItem(h, item.id, { name: n, qty, memo, corner: c }); if (n !== item.name && fav) x = setFav(x, item.name, false); return setFav(x, n, fav); }, '저장했어요');
        else {
          let merged: Item | null = null;
          act(h => { const r = addItem(h, { name: n, qty, memo, corner: c }, newId()); merged = r.merged; return fav ? setFav(r.home, n, true) : r.home; });
          const m = merged as Item | null; say(m ? `이미 있는 ${m.name}, ${m.qty}개로 늘렸어요` : `${n} ${qty}개를 적었어요`);
        }
        onClose();
      }}>
        <label className="f" htmlFor="i-name">물건 이름</label>
        <NameInput id="i-name" value={name} onChange={setName} onPick={setName} maxLength={NAME_MAX} placeholder="우유" autoFocus={!item} inline />
        <label className="f" htmlFor="i-qty">수량</label>
        <input className="in" id="i-qty" name="qty" type="number" inputMode="numeric" min={1} max={99} defaultValue={item?.qty ?? 1} />
        <label className="f" htmlFor="i-memo">메모 (선택)</label>
        <input className="in" id="i-memo" name="memo" maxLength={MEMO_MAX} defaultValue={item?.memo} placeholder="브랜드나 크기" autoComplete="off" />
        <label className="f" htmlFor="i-corner">마트 코너</label>
        <select className="in" id="i-corner" value={corner ?? auto} onChange={e => setCorner(Number(e.target.value))}>{CORNERS.map((c, i) => <option key={c} value={i}>{c}</option>)}</select>
        <label className="row sp" style={{ minHeight: 56, marginTop: 10 }}><b>자주 사는 물건에 두기</b><input type="checkbox" className="sw" checked={fav} onChange={e => setF(e.target.checked)} /></label>
        <p className="err" role="alert">{err}</p>
        <button className="btn w" style={{ marginTop: 10 }}>{item ? '저장' : '추가'}</button>
      </form>
    </Dialog>
  );
}
