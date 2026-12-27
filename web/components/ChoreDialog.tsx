'use client';
import { useState } from 'react';
import { checkChore, CHORE_NAME_MAX, draftOf, removeChore, saveChore, type Chore, type Draft } from '@/lib/chores';
import { DAYS } from '@/lib/day';
import { jo } from '@/lib/ko';
import { WORDS } from '@/lib/kinds';
import { act, newId, useGroup, useHome, useToday } from '@/lib/store';
import { Dialog, PickMember } from './ui';
import { useEnter } from './useEnter';

export default function ChoreDialog({ chore, onClose }: { chore: Chore | null; onClose: () => void }) {
  const home = useHome(), today = useToday(), k = WORDS[useGroup().kind];
  const [d, setD] = useState<Omit<Draft, 'min'> & { min: string }>(() => chore ? { ...draftOf(chore), min: String(chore.min) } : { name: '', time: '19:00', min: '20', days: {} });
  const whos = [...new Set(Object.values(d.days))];
  const [one, setOne] = useState<string | null>(whos.length === 1 ? whos[0] : home.me), [each, setEach] = useState(whos.length > 1), [err, setErr] = useState('');
  const set = (p: Partial<typeof d>) => { setD({ ...d, ...p }); setErr(''); };
  const save = () => {
    const f: Draft = { ...d, min: Number(d.min) }, bad = checkChore(home, f, chore?.id); setErr(bad ?? ''); if (bad) return;
    act(h => saveChore(h, f, chore?.id ?? newId(), today), chore ? '저장했어요' : `${jo(f.name.trim(), '을', '를')} 넣었어요`); onClose();
  };
  const onEnter = useEnter(save);
  const all = (who: string | null) => { setOne(who); set({ days: Object.fromEntries(Object.keys(d.days).map(k => [k, who])) }); };
  const picked = Object.keys(d.days).map(Number).sort((a, b) => a - b);
  return (
    <Dialog title={chore ? `${k.task} 고치기` : `${k.task} 추가`} onClose={onClose}>
      <form noValidate onSubmit={e => { e.preventDefault(); save(); }}>
        <label className="f" htmlFor="c-name">어떤 일인가요?</label>
        <input className="in" id="c-name" value={d.name} maxLength={CHORE_NAME_MAX} placeholder="거실 정리" autoComplete="off" enterKeyHint="done" onChange={e => set({ name: e.target.value })} onKeyDown={onEnter} />
        <div className="f">반복 요일</div>
        <div className="days">{DAYS.map((n, i) => <button type="button" key={n} aria-label={`${n}요일`} aria-pressed={i in d.days} onClick={() => { const { [i]: was, ...rest } = d.days; set({ days: was !== undefined ? rest : { ...d.days, [i]: one } }); }}>{n}</button>)}</div>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div className="grow"><label className="f" htmlFor="c-time">시각</label><input className="in" id="c-time" type="time" value={d.time} onChange={e => set({ time: e.target.value })} /></div>
          <div className="grow"><label className="f" htmlFor="c-min">걸리는 시간(분)</label><input className="in" id="c-min" type="number" inputMode="numeric" min={5} max={300} value={d.min} onChange={e => set({ min: e.target.value })} /></div>
        </div>
        <div className="f">누가 맡나요?</div>
        {!each ? <PickMember label="담당" members={home.members} value={one} onPick={all} />
          : picked.length ? picked.map(i => <div key={i} className="row each"><b>{DAYS[i]}</b><PickMember label={`${DAYS[i]}요일 담당`} members={home.members} value={d.days[i]} onPick={who => set({ days: { ...d.days, [i]: who } })} /></div>) : <p className="sub">요일을 먼저 골라 주세요</p>}
        {home.members.length > 1 && <label className="row sp" style={{ minHeight: 52, marginTop: 6 }}><b>요일마다 다르게</b><input type="checkbox" className="sw" checked={each} onChange={e => { setEach(e.target.checked); if (!e.target.checked) all(one); }} /></label>}
        <p className="err" role="alert">{err}</p>
        <button className="btn w" style={{ marginTop: 10 }}>{chore ? '저장' : '추가'}</button>
        {chore && <button type="button" className="btn r w" style={{ marginTop: 10 }} onClick={() => { act(h => removeChore(h, chore.id), `${chore.name} 지웠어요. 끝낸 기록은 남아요`); onClose(); }}>{k.task} 지우기</button>}
      </form>
    </Dialog>
  );
}
