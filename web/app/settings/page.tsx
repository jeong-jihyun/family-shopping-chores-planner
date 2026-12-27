'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import LoginDialog from '@/components/LoginDialog';
import NotifyPanel from '@/components/Notify';
import { Dialog, Icon } from '@/components/ui';
import { jo } from '@/lib/ko';
import { refresh } from '@/lib/phone';
import { WORDS } from '@/lib/kinds';
import { emptyHome } from '@/lib/shopping';
import { act, dropGroup, logout, removePerson, say, updateGroup, useReady, useView } from '@/lib/store';

export default function Settings() {
  const { home, group: g, signed } = useView(), ready = useReady(), router = useRouter(), [ask, setAsk] = useState<'' | 'end' | 'login' | 'out'>(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), k = WORDS[g.kind];
  const end = g.local ? '모든 기록 지우기' : g.mine ? '그룹 지우기' : '그룹 나가기';
  const rename = async (el: HTMLInputElement) => {
    const v = el.value.trim(); if (v === g.name) return; if (!v) { el.value = g.name; return say('그룹 이름을 적어 주세요'); }
    if (g.local) return act(h => ({ ...h, house: v }), '그룹 이름을 바꿨어요');
    const r = await updateGroup({ name: v }); if (r.err) { el.value = g.name; say(r.err); } else say('그룹 이름을 바꿨어요');
  };
  const finish = async () => {
    if (g.local) { act(emptyHome, '모든 기록을 지웠어요'); return setAsk(''); }
    setBusy(true); const r = g.mine ? await dropGroup() : await removePerson(g.me); setBusy(false); if (r.err) return setErr(r.err); setAsk(''); say(g.mine ? `${jo(g.name, '을', '를')} 지웠어요` : `${g.name}에서 나왔어요`); router.push('/groups');
  };
  return (
    <div className="nar"><div className="top"><button type="button" className="back" aria-label="돌아가기" onClick={() => history.length > 1 ? router.back() : router.push('/')}><Icon n="back" /></button><h1>설정</h1></div>
      {ready && <>
        <div className="hd" style={{ marginTop: 4 }}><h2>로그인</h2></div>
        <div className="panel"><div className="li"><div className="grow"><b>{signed ? '로그인했어요' : '로그인하지 않았어요'}</b><span className="sub">{signed ? '폰을 바꿔도 내가 만든 그룹이 그대로 보여요' : '로그인하면 기록을 서버에 저장해요'}</span></div>{signed ? <button type="button" className="btn o m" onClick={() => setAsk('out')}>로그아웃</button> : <button type="button" className="btn s m" onClick={() => setAsk('login')}>로그인</button>}</div></div>
        <NotifyPanel />
        <div className="hd"><h2>{g.name}</h2></div>
        <div className="panel"><div className="li"><label className="grow" htmlFor="house"><b>그룹 이름</b><span className="sub">{g.mine ? '10자까지' : '만든 사람만 바꿀 수 있어요'}</span></label><input key={g.id + g.name} className="in" id="house" maxLength={10} style={{ width: 160 }} defaultValue={g.name} disabled={!g.mine} enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} onBlur={e => rename(e.target)} /></div>
          {g.task && <div className="li"><label className="grow" htmlFor="ws"><b>한 주 시작</b><span className="sub">요일판과 기록에 적용돼요</span></label><select className="in" id="ws" style={{ width: 160 }} value={home.weekStart} onChange={e => act(h => ({ ...h, weekStart: e.target.value === '6' ? 6 : 0 }), '한 주 시작을 바꿨어요')}><option value={0}>월요일</option><option value={6}>일요일</option></select></div>}
          {g.local && <div className="li"><div className="grow"><b>지금은 이 폰에만 저장돼요</b><span className="sub">{signed ? '서버에 저장하면 폰을 바꿔도 그대로 보여요.' : '인터넷 기록을 지우면 함께 지워져요. 로그인하면 서버에 저장돼요.'}</span></div>{signed && <button type="button" className="btn s m" onClick={() => router.push('/auth?save=1')}>서버에 저장</button>}</div>}
          <button type="button" className="li" style={{ color: 'var(--red)' }} onClick={() => { setErr(''); setAsk('end'); }}><b className="grow">{end}</b><Icon n="go" /></button></div>
      </>}
      {ask === 'login' && <LoginDialog next={{ do: 'none' }} onClose={() => setAsk('')} />}
      {ask === 'out' && <Dialog title="로그아웃할까요?" onClose={() => setAsk('')}><p style={{ margin: '6px 0 18px' }}>내가 만든 그룹은 이 폰에서 보이지 않아요. 다시 로그인하면 그대로 보여요.</p><div className="row"><button type="button" className="btn o grow" onClick={() => setAsk('')}>그만두기</button><button type="button" className="btn grow" disabled={busy} onClick={async () => { setBusy(true); await logout(); await refresh(); setBusy(false); setAsk(''); say('로그아웃했어요'); router.push('/groups'); }}>로그아웃</button></div></Dialog>}
      {ask === 'end' && <Dialog title={g.local ? '모든 기록을 지울까요?' : g.mine ? `${jo(g.name, '을', '를')} 지울까요?` : `${g.name}에서 나갈까요?`} onClose={() => setAsk('')}><p style={{ margin: '6px 0 18px' }}>{g.local ? `장보기 ${home.items.length}개, 집안일 ${home.chores.length}가지와 끝낸 기록, 이름표, 자주 사는 물건, 그룹 이름이 처음 상태로 돌아가요.` : g.mine ? `함께 쓰는 ${g.members.filter(m => m.on).length}명 모두 볼 수 없게 되고, 되돌릴 수 없어요. ${k.shop} ${home.items.length}개와 ${k.task} ${home.chores.length}가지, 끝낸 기록이 지워져요.` : '다시 들어오려면 새 초대 코드가 필요해요. 맡은 일은 담당 없음이 돼요.'}</p>
        <p className="err" role="alert">{err}</p><div className="row"><button type="button" className="btn o grow" onClick={() => setAsk('')}>그만두기</button><button type="button" className="btn r grow" disabled={busy} onClick={finish}>{g.local || g.mine ? '지우기' : '나가기'}</button></div></Dialog>}
    </div>
  );
}
