'use client';
import { answerAsk, answered, dropAsk, inbox, live, sent, taskOf } from '@/lib/asks';
import { memberOf, picOf, type Ask } from '@/lib/chores';
import { jo } from '@/lib/ko';
import { act, say, useHome, useToday } from '@/lib/store';
import { dayOf } from './SwapDialog';
import { Icon, Mag, Pic } from './ui';

/** 받은 부탁. 홈의 맨 앞에 둔다 */
export function Inbox() {
  const home = useHome(), today = useToday(), list = inbox(home, today, Date.now()); if (!list.length) return null;
  const reply = (x: Ask, ok: boolean) => {
    if (!live(home, x, today, Date.now())) return say('그사이 일이 바뀌어서 부탁이 취소됐어요');
    act(h => answerAsk(h, x.id, ok, today, Date.now()), ok ? (x.b ? '담당을 바꿨어요' : '내가 맡았어요') : `${memberOf(home, x.from)?.name}에게 어렵다고 알렸어요`, false);
  };
  const side = (key: string | null, label: string) => { const t = key ? taskOf(home, key) : null; return <div className="c"><small>{label}</small><Pic k={t ? picOf(t.name) : 'etc'} /><b>{t?.name ?? '바꾸는 일 없음'}</b><span className="sub">{t ? <>{dayOf(t, today)}{t.min > 0 && <><br />약 {t.min}분</>}</> : '부탁만 들어 주면 돼요'}</span></div>; };
  return <div className="rcv"><div className="hd"><h2>받은 부탁{list.length > 1 && ` ${list.length}개`}</h2><span className="tag c">답이 필요해요</span></div>
    {list.map(x => { const m = memberOf(home, x.from), n = m?.name ?? ''; return <section className="memo req" key={x.id} aria-label={`${n}의 부탁`}>
      <div className="row" style={{ gap: 12 }}><Mag m={m} size="b" /><h3>{jo(n, '이', '가')} {x.b ? '일을 바꾸고 싶어 해요' : '일을 부탁했어요'}</h3></div>
      <div className="sw2">{side(x.a, '내가 맡을 일')}<Icon n="swap" />{side(x.b, `${jo(n, '이', '가')} 맡을 일`)}</div>
      {x.why && <p className="why">“{x.why}”</p>}
      <div className="row"><button type="button" className="btn o grow" onClick={() => reply(x, false)}>이번엔 어려워요</button><button type="button" className="btn grow" onClick={() => reply(x, true)}>{x.b ? '바꿀게요' : '맡을게요'}</button></div>
    </section>; })}</div>;
}
/** 내가 보낸 부탁과 돌아온 답 */
export function Sent() {
  const home = useHome(), today = useToday(), wait = sent(home, today, Date.now()), back = answered(home); if (!wait.length && !back.length) return null;
  return <><div className="hd"><h2>보낸 부탁</h2>{wait.length > 0 && <span className="tag">답 기다리는 중</span>}</div><div className="panel">
    {back.map(x => { const m = memberOf(home, x.to), n = m?.name ?? ''; return <div className="li" key={x.id}><Mag m={m} /><div className="grow"><b>{x.st === 'ok' ? `${jo(n, '이', '가')} ${x.b ? '바꿔 줬어요' : '맡아 줬어요'}` : `${jo(n, '은', '는')} 이번엔 어렵대요`}</b><span className="sub">{x.st === 'ok' ? `${jo(x.an, '은', '는')} ${jo(n, '이', '가')} 맡아요` : `${jo(x.an, '은', '는')} 그대로 내 담당이에요`}</span></div><button type="button" className="lk" aria-label={`${x.an} 부탁 답 확인`} onClick={() => act(h => dropAsk(h, x.id))}>확인</button></div>; })}
    {wait.map(x => <div className="li" key={x.id}><Mag m={memberOf(home, x.to)} /><div className="grow"><b>{memberOf(home, x.to)?.name}에게 {x.an}</b><span className="sub">답이 올 때까지 내 담당이에요</span></div><button type="button" className="lk" aria-label={`${x.an} 부탁 취소`} onClick={() => act(h => dropAsk(h, x.id), '부탁을 취소했어요')}>취소</button></div>)}
  </div></>;
}
