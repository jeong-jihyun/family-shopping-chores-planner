'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import BuyDialog, { until } from '@/components/BuyDialog';
import FavDialog from '@/components/FavDialog';
import ItemDialog from '@/components/ItemDialog';
import NameInput from '@/components/NameInput';
import { Art, Check, Icon } from '@/components/ui';
import { dayKey } from '@/lib/day';
import { WORDS } from '@/lib/kinds';
import { BAG } from '@/lib/pics';
import { addItem, clearDone, left, NAME_MAX, parseLine, removeItem, toggleItem, type Item } from '@/lib/shopping';
import { act, closeLink, newId, say, useGroup, useHome, useReady } from '@/lib/store';

type Filter = 'all' | 'todo' | 'done';
const EMPTY: Record<Filter, [string, string]> = {
  all: ['목록이 비어 있어요', '위 칸에 필요한 물건을 적어 보세요'],
  todo: ['남은 것이 없어요', '필요한 물건이 생기면 위 칸에 적어 주세요'],
  done: ['아직 담은 물건이 없어요', '물건 앞의 칸을 누르면 여기로 모여요'],
};
export default function Shopping() {
  const g = useGroup(), k = WORDS[g.kind], [buy, setBuy] = useState(false), filters: [Filter, string][] = [['all', '전체'], ['todo', k.todo], ['done', k.got]];
  const home = useHome(), ready = useReady(), input = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState<Filter>('all'), [edit, setEdit] = useState<Item | null>(null), [text, setText] = useState(''), [favs, setFavs] = useState(false);
  const n = left(home).length, done = home.items.length - n;
  const list = home.items.filter(x => filter === 'all' || (filter === 'done') === x.done).sort((a, b) => Number(a.done) - Number(b.done));
  const add = (name: string, qty: number) => {
    const { merged } = addItem(home, { name, qty }, '');
    act(h => addItem(h, { name, qty }, newId()).home, merged ? `이미 있는 ${merged.name}, ${merged.qty}개로 늘렸어요` : `${name} ${qty}개를 적었어요`);
  };
  return (
    <>
      <div className="row sp" style={{ marginBottom: 14 }}><h1>{k.shop}</h1>{ready && <button type="button" className="btn s m" onClick={() => setBuy(true)}><Icon n="link" />{k.shop} 부탁</button>}</div>
      {ready && g.link && <div className="panel p ask lkd"><div className="grow"><b>부탁 링크가 열려 있어요</b><p className="sub">{until(g.link.exp)}에 닫혀요</p></div><button type="button" className="btn o m" onClick={async () => { const r = await closeLink(); say(r.err ?? '부탁 링크를 닫았어요'); }}>지금 닫기</button></div>}
      <div className="g2">
        <div>
          <form className="row" style={{ gap: 8 }} onSubmit={e => {
            e.preventDefault(); const p = parseLine(text);
            if (!p) say('물건 이름을 적어 주세요'); else { add(p.name, p.qty); setText(''); if (filter === 'done') setFilter('all'); }
            input.current?.focus();
          }}>
            <NameInput ref={input} value={text} onChange={setText} maxLength={NAME_MAX + 5} label="물건 이름" placeholder="두부 2"
              onPick={name => { add(name, parseLine(text)?.qty ?? 1); setText(''); if (filter === 'done') setFilter('all'); }} />
            <button className="btn">추가</button>
          </form>
          <p className="sub" style={{ margin: '6px 2px 0' }}>엔터를 누르면 바로 추가돼요. 이름 뒤 숫자는 수량이에요</p>
          {ready && <>
            <div className="hd" style={{ margin: '14px 0 4px' }}><div className="row" style={{ gap: 4 }}><h2>자주 사는 물건</h2><button type="button" className="lk" style={{ padding: '0 8px' }} onClick={() => setFavs(true)}>편집</button></div><Art svg={BAG('bg')} /></div>
            <div className="chips wrap">{home.favs.map(f => {
              const on = home.items.find(x => x.name === f && !x.done);
              return <button type="button" key={f} className={`chip${on ? ' has' : ''}`} aria-label={on ? `${f} 목록에서 빼기` : `${f} 추가`} onClick={() => on ? act(h => removeItem(h, on.id), `${f} 뺐어요`) : add(f, 1)}><Icon n={on ? 'ok' : 'plus'} />{f}</button>;
            })}{!home.favs.length && <p className="sub">편집을 눌러 자주 사는 물건을 등록해 보세요</p>}</div>
          </>}
        </div>
        <div>
          <div className="hd"><div className="chips wrap">{filters.map(([k, v]) => <button type="button" key={k} className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{v}</button>)}</div>{ready && <span className="sub">{n}개 남음</span>}</div>
          <div className="panel">
            {ready && list.map(x => (
              <div key={x.id} className={`li${x.done ? ' d' : ''}`}>
                <Check on={x.done} label={x.done ? `${x.name} 담음 취소` : `${x.name} 담음`} onClick={() => act(h => toggleItem(h, x.id, dayKey()))} />
                <button type="button" className="grow" style={{ textAlign: 'left', minHeight: 48 }} aria-label={`${x.name} ${x.qty}개 고치기`} onClick={() => setEdit(x)}><b>{x.name} {x.qty}개</b>{(x.memo || x.guest) && <span className="sub">{[x.memo, x.guest && '부탁받은 사람이 담았어요'].filter(Boolean).join(', ')}</span>}</button>
                <button type="button" className="back" style={{ margin: '0 -10px 0 0', color: 'var(--mute)' }} aria-label={`${x.name} 지우기`} onClick={() => act(h => removeItem(h, x.id), `${x.name} 지웠어요`)}><Icon n="x" /></button>
              </div>
            ))}
            {ready && !list.length && <div className="empty"><b>{EMPTY[filter][0]}</b>{EMPTY[filter][1]}</div>}
          </div>
          {n > 0 && <Link className="btn w" style={{ marginTop: 14 }} href="/shopping/mart"><Icon n="cart" />{k.go}</Link>}
          {done > 0 && <button type="button" className="btn o w" style={{ marginTop: 10 }} onClick={() => act(clearDone, `담은 물건 ${done}개를 정리했어요`)}>담은 물건 {done}개 정리</button>}
        </div>
      </div>
      {buy && <BuyDialog onClose={() => setBuy(false)} />}
      {favs && <FavDialog onClose={() => setFavs(false)} />}
      {edit && <ItemDialog item={edit} onClose={() => setEdit(null)} />}
    </>
  );
}
