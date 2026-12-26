'use client';
import { useEffect, useRef, type KeyboardEvent } from 'react';
/** 엔터로 등록하기. 폰 자판은 한글을 계속 '입력 중'으로 두므로 조합 중 엔터를 막지 않고, 글자를 확정한 뒤 한 번만 실행한다.
    엔터였으면 true를 돌려준다 */
export function useEnter(run: () => void) {
  const latest = useRef(run), sent = useRef(-1000);
  useEffect(() => { latest.current = run; });
  return (e: KeyboardEvent<HTMLInputElement>): boolean => {
    if (e.key !== 'Enter') return false;
    e.preventDefault();
    // 조합을 끝내는 엔터와 진짜 엔터를 잇달아 보내는 PC가 있어 두 번 등록되지 않게 한다
    if (e.repeat || e.timeStamp - sent.current < 200) return true;
    if (!e.nativeEvent.isComposing) { latest.current(); return true; }
    sent.current = e.timeStamp; const el = e.currentTarget; el.blur();
    setTimeout(() => { latest.current(); if (el.isConnected) el.focus(); });
    return true;
  };
}
