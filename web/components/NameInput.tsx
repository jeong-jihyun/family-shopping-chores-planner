'use client';
import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { cornerOf, parseLine } from '@/lib/shopping';
import { suggest } from '@/lib/suggest';
import { useHome } from '@/lib/store';
import { Pic } from './ui';

type Props = { value: string; onChange: (v: string) => void; onPick: (name: string) => void; maxLength: number; placeholder: string; id?: string; label?: string; autoFocus?: boolean; inline?: boolean; skipFavs?: boolean; ref?: Ref<HTMLInputElement | null> };
/** 물건 이름 칸 + 자동완성. inline이면 창 안에서 잘리지 않게 칸 아래를 밀어내며 펼친다 */
export default function NameInput({ value, onChange, onPick, maxLength, placeholder, id, label, autoFocus, inline, skipFavs, ref }: Props) {
  const home = useHome(), box = useRef<HTMLInputElement>(null), list = useId(), sent = useRef(-1000);
  const [open, setOpen] = useState(false), [at, setAt] = useState(-1);
  useImperativeHandle(ref, () => box.current!, []);
  const q = parseLine(value)?.name ?? '';
  const names = open && q ? suggest(home, q, 40).filter(n => !(inline && n === q) && !(skipFavs && home.favs.includes(n))).slice(0, 6) : [];
  const pick = (name: string) => {
    // 한글이 조합 중이면 비운 칸에 마지막 글자가 되살아나는 폰이 있어, 조합을 끝내고 채운다
    box.current?.blur(); onPick(name); setOpen(false); setAt(-1); box.current?.focus();
  };
  const enter = () => {
    if (at >= 0 && names[at]) return pick(names[at]);
    if (/^[ㄱ-ㅎ\s]+$/.test(q) && names[0]) return pick(names[0]); // 초성만 썼으면 맨 위 추천으로
    setOpen(false); box.current?.form?.requestSubmit();
  };
  const latest = useRef(enter);
  useEffect(() => { latest.current = enter; });
  return (
    <div className={`ac grow${inline ? ' il' : ''}`}>
      <input ref={box} id={id} className="in" value={value} maxLength={maxLength} placeholder={placeholder} aria-label={label} autoFocus={autoFocus} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done"
        role="combobox" aria-expanded={names.length > 0} aria-controls={list} aria-autocomplete="list" aria-activedescendant={at >= 0 && names[at] ? `${list}-${at}` : undefined}
        onChange={e => { onChange(e.target.value); setOpen(true); setAt(-1); }} onBlur={() => setOpen(false)}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            // 조합을 끝내는 엔터와 진짜 엔터를 잇달아 보내는 PC가 있어 두 번 등록되지 않게 한다
            if (e.repeat || e.timeStamp - sent.current < 200) return;
            if (!e.nativeEvent.isComposing) return enter();
            // 폰 자판은 글자를 계속 '입력 중'으로 둔다. 칸을 잠깐 벗어나 글자를 확정한 뒤 등록하고 돌아온다
            sent.current = e.timeStamp; const el = e.currentTarget; el.blur();
            setTimeout(() => { latest.current(); if (el.isConnected) el.focus(); });
            return;
          }
          if (e.nativeEvent.isComposing) return;
          if (!names.length) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setAt((at + 1) % names.length); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((at <= 0 ? names.length : at) - 1); }
          else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); }
        }} />
      {names.length > 0 && <ul id={list} role="listbox" aria-label="추천 물건">{names.map((n, i) => {
        const on = home.items.find(x => x.name === n && !x.done);
        return <li key={n} id={`${list}-${i}`} role="option" aria-selected={i === at} onPointerDown={e => { if (e.pointerType === 'mouse') e.preventDefault(); }} onMouseDown={e => e.preventDefault()} onClick={() => pick(n)}>
          <Pic k={`c${cornerOf(home, n)}`} /><b className="grow">{n}</b>{on ? <span className="tag">목록에 {on.qty}개</span> : home.favs.includes(n) && <span className="sub">자주 사요</span>}</li>;
      })}</ul>}
    </div>
  );
}
