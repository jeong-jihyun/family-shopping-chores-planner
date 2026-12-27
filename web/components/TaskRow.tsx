'use client';
import { mark, memberOf, picOf, unmark, type Task } from '@/lib/chores';
import { act, useHome } from '@/lib/store';
import { Check, Mag, Pic } from './ui';

export const flip = (t: Task) => t.mark ? act(h => unmark(h, t.key), `${t.name}, ${t.mark.st === 'skip' ? '건너뛰기를' : '끝냄을'} 취소했어요`) : act(h => mark(h, t, 'done'), `${t.name} 끝냈어요`);
export const when = (t: Task) => t.mark ? (t.mark.st === 'skip' ? '이번엔 건너뜀' : `${t.time} 끝냄`.trim()) : t.once ? '룰렛으로 뽑은 일' : `${t.time} · 약 ${t.min}분`;
export default function TaskRow({ t, onOpen, sub, noCheck }: { t: Task; onOpen: (t: Task) => void; sub?: string; noCheck?: boolean }) {
  const home = useHome(), m = memberOf(home, t.who), name = m?.name ?? (t.mark?.who || '담당 없음');
  return (
    <div className={`li${t.mark ? ' d' : ''}`}>
      {!noCheck && <Check on={!!t.mark} label={t.mark ? `${t.name} 되돌리기` : `${t.name} 끝냄`} onClick={() => flip(t)} />}<Pic k={picOf(t.name)} />
      <button type="button" className="grow open" aria-label={`${t.name}, ${name}, 자세히`} onClick={() => onOpen(t)}><span className="grow"><b>{t.name}</b><span className="sub">{sub ?? when(t)}</span></span><span className="own"><Mag m={m} size="t" />{name}</span></button>
    </div>
  );
}
