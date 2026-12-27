'use client';
import Link from 'next/link';
import { useState } from 'react';
import ItemDialog from '@/components/ItemDialog';
import { Art, Check, Icon, Mag, Pic } from '@/components/ui';
import TaskDialog from '@/components/TaskDialog';
import { flip, when } from '@/components/TaskRow';
import ChoreDialog from '@/components/ChoreDialog';
import { mark, memberOf, missed, picOf, tasksOn, type Chore, type Task } from '@/lib/chores';
import { dayKey, dayLabel, DAYS, dow } from '@/lib/day';
import { jo } from '@/lib/ko';
import { WORDS } from '@/lib/kinds';
import { BASK, SCENE } from '@/lib/pics';
import { Inbox, Sent } from '@/components/Asks';
import InviteDialog from '@/components/InviteDialog';
import { NotifyAsk } from '@/components/Notify';
import { left, toggleItem } from '@/lib/shopping';
import { act, useGroup, useHome, useReady, useToday } from '@/lib/store';

export default function HomePage() {
  const home = useHome(), ready = useReady(), g = useGroup(), k = WORDS[g.kind], [deco, left1, right1] = SCENE[g.kind], [inv, setInv] = useState(false);
  const today = useToday(), [add, setAdd] = useState(false), [more, setMore] = useState(false), [open, setOpen] = useState<Task | null>(null), [edit, setEdit] = useState<Chore | null>(null);
  const on = ready && g.task && !!today && home.chores.length + home.once.length > 0, tasks = on ? tasksOn(home, today) : [];
  const mine = tasks.filter(t => t.who === home.me), rest = tasks.filter(t => t.who !== home.me), late = on ? missed(home, today) : [], n = mine.filter(t => !t.mark).length, me = memberOf(home, home.me)?.name ?? '';
  const todo = left(home), show = todo.slice(0, 3);
  return (
    <>
      <section className={`fr k-${g.kind}`}>
        <div className="tile" /><Art svg={deco} />
        <p className="sub">{ready ? dayLabel(today || dayKey()) : '\u00a0'}</p>
        <h1>{!ready ? '\u00a0' : on ? (n ? `${me}, 오늘 ${n}개 남았어요` : mine.length ? '오늘 맡은 일을 다 끝냈어요' : '오늘은 맡은 일이 없어요') : !g.shop ? `${jo(k.task, '을', '를')} 정해 볼까요?` : todo.length ? `${jo(k.list, '이', '가')} ${todo.length}개 있어요` : `${jo(k.list, '이', '가')} 없어요`}</h1>
        <div className="door"><div className="sheet"><Art svg={left1} /><Art svg={right1} />
          {on && mine.map(t => (
            <div className={`st${t.mark ? ' d' : ''}`} key={t.key}>
              <Check on={!!t.mark} label={t.mark ? `${t.name} 되돌리기` : `${t.name} 끝냄`} onClick={() => flip(t)} /><Pic k={picOf(t.name)} />
              <button type="button" className="grow open" aria-label={`${t.name} 자세히`} onClick={() => setOpen(t)}><span><b>{t.name}</b><span className="sub">{when(t)}</span></span></button>
            </div>
          ))}
          {on && !mine.length && <div className="st"><div><b>푹 쉬어요</b><span className="sub">다음 일은 {k.task} 탭에서 볼 수 있어요</span></div></div>}
          {ready && !on && g.shop && show.map(x => (
            <div className="st" key={x.id}>
              <Check on={false} label={`${x.name} 담음`} onClick={() => act(h => toggleItem(h, x.id, dayKey()), `${x.name} 담았어요`)} />
              <Pic k={`c${x.corner}`} />
              <div className="grow"><b>{x.name}</b><span className="sub">{x.qty}개{x.memo && `, ${x.memo}`}</span></div>
            </div>
          ))}
          {ready && !on && !g.shop && <div className="st"><div><b>아직 정한 일이 없어요</b><span className="sub">{k.taskSub}</span></div></div>}
          {ready && !on && g.shop && !show.length && <div className="st"><div><b>필요한 물건을 적어 보세요</b><span className="sub">적으면 이 메모지에 붙어요</span></div></div>}
          {!ready && <div className="st" />}
        </div></div>
      </section>
      {ready && g.members.length <= 1 && <div className="panel p ask"><div className="grow"><b>함께 쓸 사람을 초대해 보세요</b><p className="sub">초대 코드를 카카오톡이나 문자로 보내요</p></div><button type="button" className="btn m" onClick={() => setInv(true)}><Icon n="plus" />초대</button></div>}
      {on && <Inbox />}<NotifyAsk />
      <div className="g2">
        <div>
          {on && <Sent />}
          {late.length > 0 && <><div className="hd"><h2>지난 일 {late.length}개</h2><span className="tag c">이번 주</span></div>
            <div className="memo late">{(more ? late : late.slice(0, 3)).map(t => <div className="li" key={t.key}><Pic k={picOf(t.name)} /><div className="grow"><b>{t.name}</b><span className="sub">{DAYS[dow(t.date)]}요일{t.who ? '' : ', 담당 없음'}</span></div>
              <button type="button" className="btn m" aria-label={`${DAYS[dow(t.date)]}요일 ${t.name} 끝냄`} onClick={() => act(h => mark(h, t, 'done'), `${t.name} 끝냈어요`)}>끝냄</button><button type="button" className="btn o m" aria-label={`${DAYS[dow(t.date)]}요일 ${t.name} 건너뛰기`} onClick={() => act(h => mark(h, t, 'skip'), `${t.name}, 이번엔 건너뛰어요`)}>건너뛰기</button></div>)}
              {late.length > 1 && <div className="row sp">{late.length > 3 && !more ? <button type="button" className="lk" onClick={() => setMore(true)}>나머지 {late.length - 3}개 보기</button> : <span />}<button type="button" className="lk" onClick={() => act(h => late.reduce((x, t) => mark(x, t, 'skip'), h), `지난 일 ${late.length}개를 건너뛰었어요`)}>모두 건너뛰기</button></div>}</div></>}
          {g.shop && <><div className="hd"><h2>{k.list}{ready && todo.length > 0 && ` ${todo.length}개`}</h2><Link className="lk row" href="/shopping">목록 보기</Link></div>
          <div className="panel p bk"><Art svg={BASK} />
            <p style={{ marginBottom: 14, paddingRight: 78, minHeight: 52 }}>{!ready ? '' : todo.length ? todo.slice(0, 6).map(x => x.name).join(', ') + (todo.length > 6 ? ` 외 ${todo.length - 6}개` : '') : '목록이 비어 있어요'}</p>
            <div className="row">{todo.length > 0 && <Link className="btn grow" href="/shopping/mart"><Icon n="cart" />{k.go}</Link>}<button type="button" className={`btn ${todo.length ? 's' : 'grow'}`} onClick={() => setAdd(true)}>{todo.length ? '추가' : '물건 추가'}</button></div>
          </div></>}
        </div>
        <div>
          {on ? <><div className="hd"><h2>오늘 다른 {k.task}</h2><Link className="lk row" href="/chores">요일판 보기</Link></div>
            <div className="panel">{rest.map(t => { const m = memberOf(home, t.who); return <button type="button" className={`li${t.mark ? ' d' : ''}`} key={t.key} onClick={() => setOpen(t)}><Mag m={m} /><div className="grow"><b>{t.name}</b><span className="sub">{m?.name ?? (t.mark?.who || '담당 없음')}, {t.time || '뽑기로 정한 일'}</span></div><span className="tag">{t.mark ? (t.mark.st === 'skip' ? '건너뜀' : '끝냄') : '예정'}</span></button>; })}{!rest.length && <div className="empty">오늘은 다른 {jo(k.task, '이', '가')} 없어요</div>}</div></>
          : ready && g.task && <><div className="hd"><h2>{k.task}</h2></div>
            <div className="panel"><Link className="li" href="/chores/start"><Pic k="dish" /><div className="grow"><b>{k.task}도 함께 정리해 볼까요?</b><span className="sub">자주 하는 일을 고르면 바로 시작돼요</span></div><Icon n="go" /></Link></div></>}
        </div>
      </div>
      {open && <TaskDialog task={open} canDone onClose={() => setOpen(null)} onEdit={id => { setOpen(null); setEdit(home.chores.find(c => c.id === id) ?? null); }} />}
      {edit && <ChoreDialog chore={edit} onClose={() => setEdit(null)} />}
      {inv && <InviteDialog onClose={() => setInv(false)} />}
      {add && <ItemDialog item={null} onClose={() => setAdd(false)} />}
    </>
  );
}
