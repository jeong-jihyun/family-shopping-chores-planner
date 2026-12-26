'use client';
import { useState } from 'react';
import { Dialog, Icon } from '@/components/ui';
import { emptyHome } from '@/lib/shopping';
import { act, say, useHome, useReady } from '@/lib/store';

export default function Settings() {
  const home = useHome(), ready = useReady(), [ask, setAsk] = useState(false);
  return (
    <div className="nar"><h1>설정</h1>
      <div className="hd"><h2>우리집</h2></div>
      <div className="panel"><div className="li"><label className="grow" htmlFor="house"><b>집 이름</b><span className="sub">10자까지</span></label>
        {ready && <input key={home.house} className="in" id="house" maxLength={10} style={{ width: 160 }} defaultValue={home.house} enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          onBlur={e => { const v = e.target.value.trim(); if (!v) { e.target.value = home.house; say('집 이름을 적어 주세요'); } else if (v !== home.house) act(h => ({ ...h, house: v }), '집 이름을 바꿨어요'); }} />}</div>
        <div className="li"><label className="grow" htmlFor="ws"><b>한 주 시작</b><span className="sub">요일판과 기록에 적용돼요</span></label>{ready && <select className="in" id="ws" style={{ width: 160 }} value={home.weekStart} onChange={e => act(h => ({ ...h, weekStart: e.target.value === '6' ? 6 : 0 }), '한 주 시작을 바꿨어요')}><option value={0}>월요일</option><option value={6}>일요일</option></select>}</div></div>
      <div className="hd"><h2>기록</h2></div>
      <div className="panel"><div className="li"><div><b>지금은 이 기기에만 저장돼요</b><span className="sub">인터넷 기록을 지우면 기록도 지워져요. 가족과 함께 쓰는 저장은 3단계에서 열려요.</span></div></div>
        <button type="button" className="li" style={{ color: 'var(--red)' }} onClick={() => setAsk(true)}><b className="grow">모든 기록 지우기</b><Icon n="go" /></button></div>
      {ask && <Dialog title="모든 기록을 지울까요?" onClose={() => setAsk(false)}><p style={{ margin: '6px 0 18px' }}>장보기 {home.items.length}개, 집안일 {home.chores.length}가지와 끝낸 기록, 이름표, 자주 사는 물건, 집 이름이 처음 상태로 돌아가요.</p>
        <div className="row"><button type="button" className="btn o grow" onClick={() => setAsk(false)}>그만두기</button><button type="button" className="btn r grow" onClick={() => { act(emptyHome, '모든 기록을 지웠어요'); setAsk(false); }}>지우기</button></div></Dialog>}
    </div>
  );
}
