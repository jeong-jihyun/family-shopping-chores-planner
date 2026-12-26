'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { ICON, picSvg } from '@/lib/pics';

export const Icon = ({ n }: { n: string }) => <svg className="i" viewBox="0 0 24 24" aria-hidden dangerouslySetInnerHTML={{ __html: ICON[n] }} />;
export const Art = ({ svg }: { svg: string }) => <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: svg }} />;
export const Pic = ({ k }: { k: string }) => <Art svg={picSvg(k)} />;
export const Check = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) => (
  <button type="button" className={`ck${on ? ' on' : ''}`} role="checkbox" aria-checked={on} aria-label={label} onClick={onClick}><i>{on && <Icon n="ok" />}</i></button>
);
/** 아래에서 올라오는 창. 브라우저 기본 dialog라 Esc·안드로이드 뒤로 가기·포커스 가두기가 된다 */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className="dlg" aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) { const r = ref.current.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) onClose(); } }}>
      <div className="row sp" style={{ marginBottom: 6 }}><h2 style={{ fontSize: 21 }}>{title}</h2><button type="button" className="back" style={{ margin: '0 -10px 0 0' }} aria-label="닫기" onClick={onClose}><Icon n="x" /></button></div>
      {children}
    </dialog>
  );
}
