'use client';
/* 이 폰의 알림 켜기와 끄기. 설정은 폰마다 따로다 */
import { useSyncExternalStore } from 'react';
import { MSG, rpc } from './api';
import { PREFS, type Prefs } from './push';
import { inKakao } from './share';
import { deviceKey } from './store';
const KEY = 'salim.push';
type Saved = { on: boolean; later: boolean; prefs: Prefs };
const FIRST: Saved = { on: false, later: false, prefs: PREFS };
let saved: Saved | null = null; const subs = new Set<() => void>();
const read = (): Saved => { if (saved) return saved; try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; saved = { on: s.on === true, later: s.later === true, prefs: { ...PREFS, ...s.prefs } }; } catch { saved = FIRST; } return saved; };
const write = (p: Partial<Saved>) => { saved = { ...read(), ...p }; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* 비공개 모드 */ } subs.forEach(f => f()); };
export const usePhone = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, read, () => FIRST);
export const later = () => write({ later: true });

export type Can = 'ok' | 'ios' | 'kakao' | 'no' | 'denied';
export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** 이 화면에서 알림을 켤 수 있는지 */
export function can(): Can {
  if (inKakao()) return 'kakao';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return isApple() ? 'ios' : 'no';
  return Notification.permission === 'denied' ? 'denied' : 'ok';
}
export const SW = () => `/sw.js?v=${process.env.NEXT_PUBLIC_BUILD}`;
export const register = () => { if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register(SW()).catch(() => {}); };
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const current = async () => (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription() ?? null;
async function save(s: PushSubscription, prefs: Prefs): Promise<string | null> {
  const { endpoint, keys } = s.toJSON(); const r = await rpc('salim_sub', { p_key: deviceKey(), p_sub: { endpoint, keys }, p_prefs: prefs }); return r.err ? MSG[r.err] ?? '이 브라우저에서는 알림을 켤 수 없어요' : null;
}
/** 켜기. 안 되면 화면에 보여 줄 말을 돌려준다. 권한은 누른 바로 그때 물어야 아이폰에서 창이 뜬다 */
export async function turnOn(): Promise<string | null> {
  if ((await Notification.requestPermission()) !== 'granted') return '폰에서 알림이 막혀 있어요. 폰 설정에서 살림당번 알림을 허용해 주세요';
  try {
    const { key } = await (await fetch('/api/push')).json(); if (!key) return '지금은 알림을 켤 수 없어요. 잠시 뒤 다시 해 주세요';
    const reg = await navigator.serviceWorker.ready, k = bytes(key); let s = await reg.pushManager.getSubscription();
    const old = s?.options.applicationServerKey && new Uint8Array(s.options.applicationServerKey); if (s && old && old.some((b, i) => b !== k[i])) { await s.unsubscribe(); s = null; }
    s ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
    const bad = await save(s, read().prefs); if (bad) { await s.unsubscribe(); return bad; } write({ on: true }); return null;
  } catch { return navigator.onLine ? '알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요' : MSG.net; }
}
export async function turnOff(): Promise<string | null> {
  try { const s = await current(); if (s) { await rpc('salim_unsub', { p_key: deviceKey(), p_endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); } write({ on: false }); return null; } catch { return '알림을 끄지 못했어요. 다시 해 주세요'; }
}
export async function setPrefs(p: Partial<Prefs>): Promise<string | null> {
  const before = read().prefs, prefs = { ...before, ...p }; write({ prefs });
  try { const s = await current(), bad = s ? await save(s, prefs) : '알림이 꺼져 있어요. 다시 켜 주세요'; if (bad) { write({ prefs: before, ...(s ? {} : { on: false }) }); return bad; } return null; } catch { write({ prefs: before }); return MSG.net; }
}
export async function testNote(): Promise<string | null> { try { const s = await current(); if (!s) { write({ on: false }); return '알림이 꺼져 있어요. 다시 켜 주세요'; } const r = await rpc('salim_test', { p_key: deviceKey(), p_endpoint: s.endpoint }); return r.err ? '알림을 껐다가 다시 켜 주세요' : null; } catch { return MSG.net; } }
/** 앱을 열 때와 로그인이 바뀔 때, 이 폰의 주소와 사람을 다시 맞춘다 */
export async function refresh() {
  if (!read().on) return;
  try { const s = Notification.permission === 'granted' ? await current() : null; if (!s) return write({ on: false }); const bad = await save(s, read().prefs); if (bad === MSG.nogroup) await turnOff(); } catch { /* 다음에 열 때 다시 */ }
}
