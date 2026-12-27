/* 초대 보내기. 문자와 공유 창은 폰의 기능을 쓰므로 비용이 없다 */
import { jo } from './ko';
export const showCode = (c: string) => `${c.slice(0, 3)}-${c.slice(3)}`;
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const inviteLink = (code: string) => `${location.origin}/join?c=${code}`;
export const inviteText = (from: string, group: string, code: string) => `${from}님이 살림당번 '${group}' 그룹에 초대했어요.\n초대 코드 ${showCode(code)}\n${inviteLink(code)}`;
/** 아이폰은 받는 사람이 없을 때 본문 앞에 &를 쓴다 */
export const smsLink = (text: string) => `sms:${/iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(text)}`;
export async function copy(text: string) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
export const inKakao = () => /KAKAOTALK/i.test(navigator.userAgent);
export const openOutside = (url: string) => { location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`; };
export const buyText = (from: string, shop: string, n: number, token: string) => `${from}님이 ${jo(shop, '을', '를')} 부탁했어요. ${n ? `모두 ${n}가지예요.` : ''}\n${location.origin}/buy?c=${token}`.replace(/ \n/, '\n');
