'use client';
/* 1단계 저장소: 이 기기에만 저장한다. 3단계에서 서버로 바뀌어도 화면은 useHome/act만 쓴다. */
import { useSyncExternalStore } from 'react';
import { emptyHome, restore, tidy, type Home } from './shopping';
import { dayKey } from './day';

const KEY = 'salim.home.v1';
const FIRST = emptyHome();
let home: Home | null = null;
let toast: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
export type Toast = { text: string; undo?: Home };
const subs = new Set<() => void>();
const ping = () => subs.forEach(f => f());

function read(): Home {
  let h: Home;
  try { h = restore(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { h = emptyHome(); }
  return tidy(h, dayKey());
}
function get(): Home { return (home ??= read()); }
function write(h: Home): boolean {
  home = h;
  try { localStorage.setItem(KEY, JSON.stringify(h)); return true; } catch { return false; }
}
function sub(f: () => void) {
  subs.add(f);
  const other = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { home = null; ping(); } };
  // 앱을 켜 둔 채 날이 바뀌어도 담은 물건을 정리한다
  const wake = () => { if (document.visibilityState === 'visible') { const h = tidy(get(), dayKey()); if (h !== home) { write(h); } ping(); } };
  const tick = setInterval(wake, 60_000);
  addEventListener('storage', other); document.addEventListener('visibilitychange', wake);
  return () => { clearInterval(tick); subs.delete(f); removeEventListener('storage', other); document.removeEventListener('visibilitychange', wake); };
}
export const useHome = () => useSyncExternalStore(sub, get, () => FIRST);
/** 오늘 날짜. 켜 둔 채 자정이 지나도 화면이 따라 바뀐다. 서버에서 그릴 때는 빈 값 */
export const useToday = () => useSyncExternalStore(sub, () => dayKey(), () => '');
const never = () => () => {};
/** 서버에서 그린 첫 화면에는 저장된 값이 없다. true가 된 뒤에 목록을 그린다 */
export const useReady = () => useSyncExternalStore(never, () => true, () => false);
export const useToast = () => useSyncExternalStore(sub, () => toast, () => null);

export function say(text: string, undo?: Home) {
  toast = { text, undo }; clearTimeout(timer);
  timer = setTimeout(() => { toast = null; ping(); }, undo ? 6000 : 3500); ping();
}
/** 바꾸고 알린다. 저장에 실패하면 성공처럼 보이지 않게 알려 준다 */
export function act(change: (h: Home) => Home, text?: string, undoable = true) {
  const before = get(), after = change(before);
  if (!write(after)) say('이 기기에 저장하지 못했어요. 저장 공간이나 비공개 모드를 확인해 주세요');
  else if (text) say(text, undoable ? before : undefined);
  ping();
}
export function undo() { if (toast?.undo) write(toast.undo); toast = null; clearTimeout(timer); ping(); }
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
