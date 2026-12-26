/* 자동완성 찾기. 한글은 치는 도중에도 맞아야 한다: '계라' → 계란, 'ㅇㅇ' → 우유 */
import { WORDS } from './words.ts';
import type { Home } from './shopping.ts';

const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ'];
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const SPLIT: Record<string, string> = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
const jamo = (c: string) => {
  const n = c.charCodeAt(0) - 0xac00;
  return n < 0 || n > 11171 ? SPLIT[c] ?? c.toLowerCase() : CHO[Math.floor(n / 588)] + JUNG[Math.floor((n % 588) / 28)] + JONG[n % 28];
};
const first = (c: string) => { const n = c.charCodeAt(0) - 0xac00; return n < 0 || n > 11171 ? c.toLowerCase() : CHO[Math.floor(n / 588)]; };
const tight = (s: string) => s.replace(/\s/g, '');

/** 0 = 앞에서부터 맞음, 1 = 중간 글자부터 맞음, -1 = 안 맞음 */
export function match(name: string, query: string): -1 | 0 | 1 {
  const q = [...tight(query)].map(jamo).join(''), n = [...tight(name)];
  if (!q) return -1;
  const only = /^[ㄱ-ㅎ]+$/.test(q);
  for (let i = 0; i < n.length; i++) {
    const rest = n.slice(i);
    if (rest.map(jamo).join('').startsWith(q) || (only && rest.map(first).join('').startsWith(q))) return i ? 1 : 0;
  }
  return -1;
}
/** 자주 사는 물건 → 많이 샀던 물건 → 기본 낱말 순. 앞에서부터 맞는 것이 먼저 */
export function suggest(h: Home, query: string, max = 6): string[] {
  const seen = new Set<string>(), hit: [string[], string[]] = [[], []];
  const past = [...h.bought].sort((a, b) => b.n - a.n).map(b => b.name);
  for (const name of [...h.favs, ...past, ...WORDS.map(w => w.name)]) {
    if (seen.has(name)) continue; seen.add(name);
    const m = match(name, query); if (m !== -1) hit[m].push(name);
  }
  return [...hit[0], ...hit[1]].slice(0, max);
}
