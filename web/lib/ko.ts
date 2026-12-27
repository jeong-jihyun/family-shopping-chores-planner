/** 받침에 맞는 조사: jo('목록','을','를') → '목록을' */
export const jo = (w: string, a: string, b: string) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c < 11172 && c % 28 > 0 ? a : b); };
