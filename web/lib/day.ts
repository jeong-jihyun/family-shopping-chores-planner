/** 폰 시각 기준 날짜(YYYY-MM-DD). toISOString은 UTC라 한국 아침 9시 전에는 어제가 되므로 쓰지 않는다 */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const toDate = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k: string, n: number) => { const d = toDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
/** 월요일 0 ~ 일요일 6 */
export const dow = (k: string) => (toDate(k).getDay() + 6) % 7;
export const dayLabel = (k: string) => { const d = toDate(k); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS[dow(k)]}요일`; };
export const dateNum = (k: string) => Number(k.slice(8));
export const shortDate = (k: string) => `${Number(k.slice(5, 7))}월 ${dateNum(k)}일`;
/** 그날이 든 한 주 7일. start: 0 월요일 시작, 6 일요일 시작 */
export const weekOf = (k: string, start: 0 | 6) => { const first = addDays(k, -((dow(k) - start + 7) % 7)); return Array.from({ length: 7 }, (_, i) => addDays(first, i)); };
