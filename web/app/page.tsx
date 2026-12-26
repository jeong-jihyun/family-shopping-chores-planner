'use client';
import Link from 'next/link';
import { useState } from 'react';
import ItemDialog from '@/components/ItemDialog';
import { Art, Check, Icon, Pic } from '@/components/ui';
import { dayKey, dayLabel } from '@/lib/day';
import { BASK, PIN, PLANT, SMILE } from '@/lib/pics';
import { left, toggleItem } from '@/lib/shopping';
import { act, useHome, useReady } from '@/lib/store';

export default function HomePage() {
  const home = useHome(), ready = useReady();
  const [add, setAdd] = useState(false);
  const todo = left(home), show = todo.slice(0, 3);
  return (
    <>
      <section className="fr">
        <div className="tile" /><Art svg={PLANT} />
        <p className="sub">{ready ? `${dayLabel()}, ${home.house}` : '\u00a0'}</p>
        <h1>{!ready ? '\u00a0' : todo.length ? `장 볼 것이 ${todo.length}개 있어요` : '장 볼 것이 없어요'}</h1>
        <div className="door"><div className="sheet"><Art svg={SMILE} /><Art svg={PIN} />
          {ready && show.map(x => (
            <div className="st" key={x.id}>
              <Check on={false} label={`${x.name} 담음`} onClick={() => act(h => toggleItem(h, x.id, dayKey()), `${x.name} 담았어요`)} />
              <Pic k={`c${x.corner}`} />
              <div className="grow"><b>{x.name}</b><span className="sub">{x.qty}개{x.memo && `, ${x.memo}`}</span></div>
            </div>
          ))}
          {ready && !show.length && <div className="st"><div><b>필요한 물건을 적어 보세요</b><span className="sub">적으면 이 메모지에 붙어요</span></div></div>}
          {!ready && <div className="st" />}
        </div></div>
      </section>
      <div className="g2">
        <div>
          <div className="hd"><h2>장보기</h2><Link className="lk row" href="/shopping">목록 보기</Link></div>
          <div className="panel p bk"><Art svg={BASK} />
            <p style={{ marginBottom: 14, paddingRight: 78, minHeight: 52 }}>{!ready ? '' : todo.length ? todo.slice(0, 6).map(x => x.name).join(', ') + (todo.length > 6 ? ` 외 ${todo.length - 6}개` : '') : '장보기 목록이 비어 있어요'}</p>
            <div className="row">{todo.length > 0 && <Link className="btn grow" href="/shopping/mart"><Icon n="cart" />장보기 시작</Link>}<button type="button" className={`btn ${todo.length ? 's' : 'grow'}`} onClick={() => setAdd(true)}>{todo.length ? '추가' : '물건 추가'}</button></div>
          </div>
        </div>
        <div>
          <div className="hd"><h2>집안일</h2></div>
          <div className="panel"><Link className="li" href="/chores"><Pic k="dish" /><div className="grow"><b>집안일 요일판을 준비하고 있어요</b><span className="sub">2단계에서 열려요</span></div><Icon n="go" /></Link></div>
        </div>
      </div>
      {add && <ItemDialog item={null} onClose={() => setAdd(false)} />}
    </>
  );
}
