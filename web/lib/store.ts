'use client';
/* 저장소. 화면은 useHome(지금 그룹의 내용)과 act(바꾸기)만 쓴다.
   - 아무도 초대하지 않은 '이 기기 그룹'(local)은 전처럼 이 폰에만 저장한다.
   - 함께 쓰는 그룹은 폰에 먼저 저장하고 서버와 맞춘다. base는 서버와 마지막으로 맞춘 내용, doc은 지금 내용이라 둘이 다르면 아직 안 보낸 것이 있다. */
import { useSyncExternalStore } from 'react';
import { MSG, rpc, signedIn, signOut, type Reply } from './api';
import { freeName, type Member } from './chores';
import { dayKey } from './day';
import { FAVS, type Kind } from './kinds';
import { emptyHome, restore, tidy, type Home } from './shopping';
import { docOf, patch, same, type Doc } from './sync';

export type Person = Member & { on: boolean; owner: boolean; code: string | null };
export type Meta = { id: string; kind: Kind; name: string; shop: boolean; task: boolean; mine: boolean; me: string; members: Person[]; local: boolean; /** 열려 있는 장보기 부탁 링크 */ link?: { t: string; exp: string } | null };
type Shared = Omit<Meta, 'local'> & { ver: number; base: Doc; doc: Doc };
type Disk = { key: string; cur: string | null; shop: boolean; task: boolean; groups: Shared[] };
export type View = { home: Home; group: Meta; groups: { meta: Meta; home: Home }[]; pick: boolean; signed: boolean; off: boolean };
export type Toast = { text: string; undo?: { id: string; from: Home; to: Home } };

const KEY = 'salim.home.v1', GKEY = 'salim.groups.v1', OPEN = 'salim.open';
const FIRST = emptyHome();
let local: Home | null = null, disk: Disk | null = null, view: View | null = null, toast: Toast | null = null, timer: ReturnType<typeof setTimeout> | undefined, off = false;
const subs = new Set<() => void>();
const ping = () => { view = null; subs.forEach(f => f()); };
const newKey = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');

function getLocal(): Home {
  if (local) return local; let h: Home;
  try { h = restore(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { h = emptyHome(); }
  return (local = tidy(h, dayKey()));
}
function getDisk(): Disk {
  if (disk) return disk; let d: Partial<Disk> = {};
  try { d = JSON.parse(localStorage.getItem(GKEY) ?? '{}') ?? {}; } catch { /* 깨졌으면 서버에서 다시 받는다 */ }
  const groups = Array.isArray(d.groups) ? d.groups.filter(g => g && typeof g.id === 'string' && g.doc && g.base && Array.isArray(g.members)) : [];
  return (disk = { key: typeof d.key === 'string' && d.key.length === 64 ? d.key : newKey(), cur: d.cur ?? null, shop: d.shop !== false, task: d.task !== false, groups });
}
const put = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const setLocal = (h: Home) => { local = h; return put(KEY, h); };
const setDisk = (p: Partial<Disk>) => { disk = { ...getDisk(), ...p }; return put(GKEY, disk); };
const setGroup = (id: string, f: (g: Shared) => Shared) => setDisk({ groups: getDisk().groups.map(g => (g.id === id ? f(g) : g)) });

/** 아직 아무것도 적지 않은 이 기기 그룹은 다른 그룹이 있으면 목록에 보이지 않는다 */
const blank = (h: Home) => !h.items.length && !h.chores.length && !h.once.length && !h.members.length && !h.bought.length && !Object.keys(h.marks).length;
const homeOf = (g: Shared): Home => tidy(restore({ ...g.doc, house: g.name, members: g.members, me: g.me }), dayKey());
function localMeta(h: Home): Meta {
  const d = getDisk(); return { id: 'local', kind: 'fam', name: h.house, shop: d.shop, task: d.task, mine: true, me: h.me ?? '', local: true, members: h.members.map(m => ({ ...m, on: m.id === h.me, owner: m.id === h.me, code: null })) };
}
function get(): View {
  if (view) return view;
  const d = getDisk(), h = getLocal(), all = d.groups.map(g => { const { ver: _v, base: _b, doc: _d, ...m } = g; return { meta: { ...m, local: false }, home: homeOf(g) }; });
  if (!all.length || !blank(h)) all.unshift({ meta: localMeta(h), home: h });
  const now = all.find(x => x.meta.id === d.cur), one = now ?? all.find(x => x.meta.mine) ?? all[0];
  return (view = { home: one.home, group: one.meta, groups: all, pick: !now && all.length > 1 && !all.some(x => x.meta.mine), signed: signedIn(), off });
}
const SERVER: View = { home: FIRST, group: { id: 'local', kind: 'fam', name: FIRST.house, shop: true, task: true, mine: true, me: '', members: [], local: true }, groups: [], pick: false, signed: false, off: false };

let day = '';
function sub(f: () => void) {
  subs.add(f); if (subs.size === 1) start();
  return () => { subs.delete(f); if (!subs.size) stop(); };
}
const other = (e: StorageEvent) => { if (e.key === KEY || e.key === GKEY || e.key === null) { local = disk = null; ping(); } };
// 앱을 켜 둔 채 날이 바뀌면 담은 물건을 정리하고 화면의 날짜도 바꾼다
const wake = () => { if (document.visibilityState !== 'visible') return; if (day !== dayKey()) { day = dayKey(); const h = tidy(getLocal(), day); if (h !== local) setLocal(h); ping(); } sync(); };
const online = () => sync();
let clock: ReturnType<typeof setInterval> | undefined;
function start() {
  // 앱을 새로 열면 처음 만든 방으로 들어간다. 여는 동안에는 고른 그룹을 기억한다
  day = dayKey(); try { if (!sessionStorage.getItem(OPEN)) { sessionStorage.setItem(OPEN, '1'); setDisk({ cur: null }); view = null; } } catch { /* 비공개 모드 */ }
  // 알림을 눌러 열었으면 그 그룹으로 간다
  const at = new URLSearchParams(location.search).get('g'); if (at) { setDisk({ cur: at }); view = null; history.replaceState(history.state, '', location.pathname + location.hash); }
  addEventListener('storage', other); addEventListener('online', online); document.addEventListener('visibilitychange', wake); clock = setInterval(wake, 5000); sync();
}
function stop() { clearInterval(clock); removeEventListener('storage', other); removeEventListener('online', online); document.removeEventListener('visibilitychange', wake); }

export const useView = () => useSyncExternalStore(sub, get, () => SERVER);
export const useHome = () => useSyncExternalStore(sub, () => get().home, () => FIRST);
export const useGroup = () => useSyncExternalStore(sub, () => get().group, () => SERVER.group);
/** 오늘 날짜. 켜 둔 채 자정이 지나도 화면이 따라 바뀐다. 서버에서 그릴 때는 빈 값 */
export const useToday = () => useSyncExternalStore(sub, () => dayKey(), () => '');
const never = () => () => {};
/** 서버에서 그린 첫 화면에는 저장된 값이 없다. true가 된 뒤에 목록을 그린다 */
export const useReady = () => useSyncExternalStore(never, () => true, () => false);
export const useToast = () => useSyncExternalStore(sub, () => toast, () => null);

export function say(text: string, undo?: Toast['undo']) {
  toast = { text, undo }; clearTimeout(timer);
  timer = setTimeout(() => { toast = null; ping(); }, undo ? 6000 : 3500); ping();
}
/** 바꾸고 알린다. 저장에 실패하면 성공처럼 보이지 않게 알려 준다 */
export function act(change: (h: Home) => Home, text?: string, undoable = true) {
  const { home: before, group } = get(), after = change(before), id = group.id;
  const ok = id === 'local' ? setLocal(after) : setGroup(id, g => ({ ...g, doc: docOf(after) }));
  if (!ok) say('이 기기에 저장하지 못했어요. 저장 공간이나 비공개 모드를 확인해 주세요');
  else if (text) say(text, undoable ? { id, from: after, to: before } : undefined);
  ping(); soon();
}
export function undo() {
  const u = toast?.undo; toast = null; clearTimeout(timer);
  if (u?.id === 'local') setLocal(u.to); else if (u) setGroup(u.id, g => ({ ...g, doc: patch(g.doc, docOf(u.from), docOf(u.to)) }));
  ping(); soon();
}
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
export const openGroup = (id: string) => { setDisk({ cur: id }); ping(); };
export const setLocalUse = (p: { shop?: boolean; task?: boolean }) => { setDisk(p); ping(); };

/* ---- 서버와 맞추기 ---- */
let later: ReturnType<typeof setTimeout> | undefined, busy: Promise<void> | null = null, again = false;
const soon = () => { if (getDisk().groups.length) { clearTimeout(later); later = setTimeout(() => sync(), 350); } };
export function sync(force = false): Promise<void> {
  if (busy) { again = true; return busy; }
  if (!force && !getDisk().groups.length && !signedIn()) return Promise.resolve();
  return (busy = run().then(() => setOff(false), () => setOff(true)).finally(() => { busy = null; if (again) { again = false; sync(); } }));
}
const setOff = (x: boolean) => { if (x !== off) { off = x; ping(); } };
async function run() {
  await push(); const before = getDisk(), r = await rpc('salim_pull', { p_key: before.key, p_have: Object.fromEntries(before.groups.map(g => [g.id, g.ver])) });
  type In = Omit<Shared, 'base'> & { doc: Doc | null }; const list = r.groups as In[], d = getDisk(); let changed = false;
  const groups = list.map((n): Shared => {
    const old = d.groups.find(g => g.id === n.id), { doc: got, ver, ...meta } = n;
    const doc = got && docOf(restore({ ...got, members: n.members }));
    const next: Shared = old ? { ...meta, ver: doc ? ver : old.ver, base: doc ?? old.base, doc: doc ? patch(doc, old.base, old.doc) : old.doc } : { ...meta, ver, base: doc!, doc: doc! };
    if (old && same(old, next)) return old; changed = true; return next;
  });
  const gone = d.groups.filter(g => before.groups.some(b => b.id === g.id) && !list.some(n => n.id === g.id));
  // 받는 사이에 새로 들어간 그룹은 다음 번에 확인한다
  const fresh = d.groups.filter(g => !before.groups.some(b => b.id === g.id) && !list.some(n => n.id === g.id));
  if (changed || gone.length) {
    setDisk({ groups: [...groups, ...fresh], ...(gone.some(g => g.id === d.cur) ? { cur: null } : {}) }); ping();
    if (gone.length) say(gone.some(g => g.mine) && !r.user ? '로그인이 풀렸어요. 설정에서 다시 로그인하면 그룹이 보여요' : `${gone[0].name} 그룹에서 나왔어요`);
  }
}
async function push() {
  for (const { id } of getDisk().groups) for (let i = 0; i < 6; i++) {
    const g = getDisk().groups.find(x => x.id === id); if (!g || same(g.base, g.doc)) break;
    const sent = g.doc, r = await rpc('salim_save', { p_key: getDisk().key, g: id, p_base: g.ver, p_doc: sent });
    if (r.err === 'out') break; if (r.err) { say(MSG[r.err]); break; }
    if (r.ok) setGroup(id, x => ({ ...x, base: sent, ver: r.ver as number }));
    else { const top = docOf(restore({ ...(r.doc as Doc), members: g.members })); setGroup(id, x => ({ ...x, ver: r.ver as number, base: top, doc: patch(top, x.base, x.doc) })); ping(); }
  }
}
/** 서버에 부탁하고 바로 새로 받는다. 안 되면 화면에 보여 줄 말을 돌려준다 */
async function ask(fn: string, args: Record<string, unknown>): Promise<Reply> {
  try { const r = await rpc(fn, { p_key: getDisk().key, ...args }); if (r.err) return { err: MSG[r.err] ?? MSG.bad }; await busy?.catch(() => {}); await sync(true); return r; } catch { return { err: MSG.net }; }
}
const cur = () => get().group.id;

/** 새 그룹. 이 기기 그룹을 함께 쓰기로 바꿀 때도 쓴다 */
async function create(kind: Kind, name: string, shop: boolean, task: boolean, home: Home): Promise<string | null> {
  const id = crypto.randomUUID();
  try {
    const r = await rpc('salim_create', { p_id: id, p_kind: kind, p_name: name, p_shop: shop, p_task: task, p_doc: docOf(home), p_members: home.members, p_me: home.me });
    if (r.err) return MSG[r.err] ?? MSG.bad;
  } catch { return MSG.net; }
  await busy?.catch(() => {}); await sync(true); if (!getDisk().groups.some(g => g.id === id)) return MSG.net;
  setDisk({ cur: id }); ping(); return null;
}
export type NewGroup = { kind: Kind; name: string; me: string; shop: boolean; task: boolean };
export function createGroup(d: NewGroup) {
  const id = newId(); return create(d.kind, d.name, d.shop, d.task, { ...emptyHome(), favs: FAVS[d.kind], members: [{ id, name: d.me, color: 0 }], me: id });
}
/** 이 폰에만 있던 그룹을 함께 쓰는 그룹으로 옮긴다. 옮긴 것을 확인한 뒤에만 폰의 것을 비운다 */
export async function shareLocal(): Promise<string | null> {
  const h = getLocal(), d = getDisk(); if (!h.me) return '여기서 쓸 내 이름을 먼저 적어 주세요';
  const err = await create('fam', h.house, d.shop, d.task, h); if (!err) { setLocal(emptyHome()); setDisk({ shop: true, task: true }); ping(); } return err;
}
/** 로그인한 뒤 서버에 옮길 것이 있는지. 적어 둔 것이 있거나, 아직 그룹이 하나도 없을 때 */
export const unsaved = (): Home | null => { const h = getLocal(); return !blank(h) || !getDisk().groups.length ? h : null; };
/** 같은 이름은 번호를 붙여 부탁한다. 그사이 다른 폰이 같은 이름을 만들었으면 다음 번호로 다시 */
async function askName(fn: string, args: Record<string, unknown>, used: { id: string; name: string }[], name: string, id?: string): Promise<Reply> {
  const list = [...used];
  for (;;) { const n = freeName(list, name, id), r = await ask(fn, { ...args, p_name: n }); if (r.err !== MSG.name || list.length > used.length + 12) return r; list.push({ id: '', name: n }); }
}
export const invite = (name: string, code = true) => askName('salim_invite', { g: cur(), p_id: newId(), p_code: code }, get().group.members, name);
export const codeFor = (id: string) => ask('salim_code', { g: cur(), p_id: id });
export const renamePerson = (id: string, name: string) => askName('salim_rename', { g: cur(), p_id: id }, get().group.members, name, id);
export const removePerson = (id: string) => ask('salim_remove', { g: cur(), p_id: id });
export const updateGroup = (p: Partial<Pick<Meta, 'name' | 'shop' | 'task'>>) => { const g = { ...get().group, ...p }; return ask('salim_update', { g: g.id, p_name: g.name, p_shop: g.shop, p_task: g.task }); };
export const openLink = () => ask('salim_link_open', { g: cur() });
export const closeLink = () => ask('salim_link_close', { g: cur() });
export const deviceKey = () => { const d = getDisk(); setDisk({}); return d.key; };
export const dropGroup = () => ask('salim_drop', { g: cur() });
export type Peek = { id: string; kind: Kind; name: string; who: string; from: string; in: boolean; members: Member[] };
export async function peek(code: string): Promise<{ err: string } | Peek> { try { const r = await rpc('salim_peek', { p_key: getDisk().key, p_code: code }); return r.err ? { err: MSG[r.err] ?? MSG.bad } : r as unknown as Peek; } catch { return { err: MSG.net }; } }
export async function join(code: string, name: string): Promise<string | null> {
  setDisk({}); // 열쇠를 먼저 폰에 남긴다. 들어간 뒤 저장에 실패하면 다시 못 들어가기 때문
  const r = await askName('salim_join', { p_code: code }, [], name); if (r.err) return r.err; openGroup(r.id as string); return null;
}
/** 로그인으로 보던 그룹은 이 폰에서 치운다. 코드로 들어간 그룹은 남는다 */
export async function logout() { await sync(); await signOut(); disk = null; await sync(); if (!getDisk().groups.length || off) setDisk({ groups: getDisk().groups.filter(g => !g.mine) }); setDisk({ cur: null }); toast = null; ping(); }

/* ---- 로그인하러 다녀온 뒤 이어서 할 일 ---- */
const NEXT = 'salim.next';
export type Next = { do: 'invite'; who?: string } | { do: 'new'; group: NewGroup } | { do: 'none' };
export const keepNext = (n: Next) => put(NEXT, { ...n, at: Date.now() });
export function takeNext(): Next { try { const n = JSON.parse(localStorage.getItem(NEXT) ?? 'null'); localStorage.removeItem(NEXT); return n && Date.now() - n.at < 1_800_000 ? n : { do: 'none' }; } catch { return { do: 'none' }; } }
