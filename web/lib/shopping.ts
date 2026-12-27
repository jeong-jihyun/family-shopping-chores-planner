/* 장보기 규칙. 화면과 분리된 순수 함수라 tests/에서 그대로 시험한다. */
import { emptyChores, restoreChores, tidyChores, type ChoreState } from './chores.ts';
import { WORD_CORNER } from './words.ts';

export type Item = { id: string; name: string; qty: number; memo: string; corner: number; done: boolean; doneAt: string | null; /** 부탁 링크를 받은 사람이 담았다 */ guest?: true };
/** 실제로 담은 적이 있는 물건. 잘못 적고 지운 것은 배우지 않는다 */
export type Bought = { name: string; corner: number; n: number };
export type Home = { v: 1; house: string; items: Item[]; favs: string[]; bought: Bought[] } & ChoreState;

export const CORNERS = ['채소·과일', '정육·수산', '유제품·계란', '가공·양념', '생활용품', '기타'];
const RULES = [
  /바나나|사과|양파|대파|쪽파|마늘|감자|고구마|상추|귤|딸기|포도|버섯|당근|배추|양배추|^무$|오이|호박|시금치|콩나물|토마토|과일|채소/,
  /고기|삼겹|목살|닭|생선|고등어|갈치|오징어|새우|조개|한우|돼지/,
  /우유|계란|달걀|치즈|요거트|요구르트|버터|생크림/,
  /두부|라면|국수|파스타|간장|소금|설탕|식초|식용유|참기름|햇반|^쌀|^김$|참치|빵|만두|된장|고추장|과자|커피|생수/,
  /세제|휴지|샴푸|린스|치약|칫솔|비누|봉투|수세미|물티슈|키친|섬유유연제|건전지/,
];
export const guessCorner = (name: string) => {
  const known = WORD_CORNER.get(name.replace(/\s/g, '')); if (known !== undefined) return known;
  // 생활용품을 먼저 본다. '우유비누' 같은 이름이 식품으로 가지 않게
  for (const i of [4, 0, 1, 2, 3]) if (RULES[i].test(name)) return i;
  return 5;
};
export const NAME_MAX = 30, QTY_MAX = 99, MEMO_MAX = 40, FAV_MAX = 30, BOUGHT_MAX = 200;
export const DEFAULT_FAVS = ['우유', '계란', '두부', '바나나', '휴지', '양파', '라면', '요거트'];
export const emptyHome = (): Home => ({ v: 1, house: '우리집', items: [], favs: [...DEFAULT_FAVS], bought: [], ...emptyChores() });
/** 전에 담을 때 쓴 코너를 먼저 따른다. 한 번 고친 코너는 다음에도 그대로 */
export const cornerOf = (h: Home, name: string) => h.bought.find(b => b.name === name)?.corner ?? guessCorner(name);

/** '두부 2', '두부 2개' → 이름과 수량. '1L 우유'처럼 숫자가 앞이면 이름으로 둔다 */
export function parseLine(line: string): { name: string; qty: number } | null {
  const t = line.trim().replace(/\s+/g, ' ');
  if (!t) return null;
  const m = t.match(/^(.+?) (\d{1,2}) ?개?$/);
  if (m && +m[2] >= 1) return { name: m[1].slice(0, NAME_MAX), qty: +m[2] };
  return { name: t.slice(0, NAME_MAX), qty: 1 };
}

export function checkInput(name: string, qty: number): string | null {
  if (!name.trim()) return '물건 이름을 적어 주세요';
  if (name.trim().length > NAME_MAX) return `물건 이름은 ${NAME_MAX}자까지 적을 수 있어요`;
  if (!Number.isInteger(qty) || qty < 1 || qty > QTY_MAX) return `수량은 1부터 ${QTY_MAX}까지 적어 주세요`;
  return null;
}

type New = { name: string; qty: number; memo?: string; corner?: number };
/** 아직 안 산 같은 이름·같은 메모가 있으면 새로 만들지 않고 수량을 더한다 */
export function addItem(h: Home, n: New, id: string): { home: Home; merged: Item | null } {
  const name = n.name.trim(), memo = (n.memo ?? '').trim();
  const old = h.items.find(x => !x.done && x.name === name && (!memo || x.memo === memo));
  if (old) {
    const merged = { ...old, qty: Math.min(QTY_MAX, old.qty + n.qty) };
    return { home: { ...h, items: h.items.map(x => (x === old ? merged : x)) }, merged };
  }
  const item: Item = { id, name, qty: n.qty, memo, corner: n.corner ?? cornerOf(h, name), done: false, doneAt: null };
  return { home: { ...h, items: [item, ...h.items] }, merged: null };
}
export const editItem = (h: Home, id: string, p: Partial<Pick<Item, 'name' | 'qty' | 'memo' | 'corner'>>): Home =>
  ({ ...h, items: h.items.map(x => (x.id === id ? { ...x, ...p } : x)) });
function learn(list: Bought[], x: Item, by: 1 | -1): Bought[] {
  const old = list.find(b => b.name === x.name), rest = list.filter(b => b !== old), n = (old?.n ?? 0) + by;
  // 많이 산 것부터 두고, 200개가 넘으면 가장 적게 산 것을 버린다. 방금 산 것은 같은 횟수 가운데 앞에 둔다
  return n > 0 ? [{ name: x.name, corner: x.corner, n }, ...rest].sort((a, b) => b.n - a.n).slice(0, BOUGHT_MAX) : rest;
}
const strip = ({ guest: _, ...x }: Item): Item => x;
export function toggleItem(h: Home, id: string, today: string): Home {
  const x = h.items.find(i => i.id === id); if (!x) return h;
  return { ...h, bought: learn(h.bought, x, x.done ? -1 : 1), items: h.items.map(i => (i === x ? { ...strip(x), done: !x.done, doneAt: x.done ? null : today } : i)) };
}
export const removeItem = (h: Home, id: string): Home => ({ ...h, items: h.items.filter(x => x.id !== id) });
export const clearDone = (h: Home): Home => ({ ...h, items: h.items.filter(x => !x.done) });
/** 담은 물건은 다음 날 자동 정리 (기능정의서 3장) */
export function tidy(all: Home, today: string): Home {
  const h = tidyChores(all, today);
  const items = h.items.filter(x => !(x.done && x.doneAt !== null && x.doneAt < today));
  return items.length === h.items.length ? h : { ...h, items };
}
export const setFav = (h: Home, name: string, on: boolean): Home =>
  ({ ...h, favs: on ? [...new Set([...h.favs, name])] : h.favs.filter(f => f !== name) });
export function checkFav(h: Home, name: string): string | null {
  if (!name.trim()) return '물건 이름을 적어 주세요';
  if (h.favs.includes(name.trim())) return '이미 있는 물건이에요';
  if (h.favs.length >= FAV_MAX) return `${FAV_MAX}개까지 둘 수 있어요. 안 쓰는 것을 먼저 빼 주세요`;
  return null;
}
export function moveFav(h: Home, name: string, by: 1 | -1): Home {
  const i = h.favs.indexOf(name), j = i + by; if (i < 0 || j < 0 || j >= h.favs.length) return h;
  const favs = [...h.favs]; [favs[i], favs[j]] = [favs[j], favs[i]]; return { ...h, favs };
}
export const left = (h: Home) => h.items.filter(x => !x.done);

/** 기기에 저장된 값이 깨졌거나 예전 모양이면 쓸 수 있는 부분만 살린다 */
export function restore(raw: unknown): Home {
  const e = emptyHome();
  if (!raw || typeof raw !== 'object') return e;
  const r = raw as Record<string, unknown>;
  const items = Array.isArray(r.items) ? r.items.flatMap((x): Item[] => {
    if (!x || typeof x.id !== 'string' || typeof x.name !== 'string' || !x.name.trim()) return [];
    const qty = Number.isInteger(x.qty) && x.qty >= 1 && x.qty <= QTY_MAX ? x.qty : 1;
    const corner = Number.isInteger(x.corner) && x.corner >= 0 && x.corner < CORNERS.length ? x.corner : guessCorner(x.name);
    return [{ id: x.id, name: x.name.slice(0, NAME_MAX), qty, memo: typeof x.memo === 'string' ? x.memo.slice(0, MEMO_MAX) : '', corner, done: x.done === true, doneAt: typeof x.doneAt === 'string' ? x.doneAt : null, ...(x.done === true && x.guest === true ? { guest: true as const } : {}) }];
  }) : [];
  return { ...restoreChores(r), v: 1, house: typeof r.house === 'string' && r.house.trim() ? r.house.slice(0, 10) : e.house, items, favs: Array.isArray(r.favs) ? [...new Set(r.favs.filter((f): f is string => typeof f === 'string' && !!f.trim()))] : e.favs,
    bought: Array.isArray(r.bought) ? r.bought.flatMap((b): Bought[] => b && typeof b.name === 'string' && b.name && Number.isInteger(b.n) && b.n > 0 ? [{ name: b.name, n: b.n, corner: Number.isInteger(b.corner) && b.corner >= 0 && b.corner < CORNERS.length ? b.corner : guessCorner(b.name) }] : []).slice(0, BOUGHT_MAX) : [] };
}
