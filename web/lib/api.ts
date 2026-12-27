/* 함께 쓰기 서버(Supabase, noshow-zero 프로젝트의 salim_ 칸)와 로그인.
   아래 두 값은 브라우저에 공개되는 값이라 비밀이 아니다. 권한은 db/*.sql의 함수가 지킨다. */
import type { SupabaseClient } from '@supabase/supabase-js';
const URL_ = process.env.NEXT_PUBLIC_SALIM_API || 'https://vvnbwfkmjaxgwjfrrbvk.supabase.co';
const PUB = 'sb_publishable_euxWhCbSijGQmKVjqc5imQ_sxpbcxJ_', AUTH = 'salim.auth';
let client: Promise<SupabaseClient> | null = null;
/** 로그인할 때만 필요하므로 그때 불러온다 */
const auth = () => (client ??= import('@supabase/supabase-js').then(m => m.createClient(URL_, PUB, { auth: { flowType: 'pkce', storageKey: AUTH, detectSessionInUrl: false } })));
export const signedIn = () => { try { return !!localStorage.getItem(AUTH); } catch { return false; } };
async function token(): Promise<string | null> {
  if (!signedIn()) return null;
  const { data } = await (await auth()).auth.getSession();
  // 인터넷이 끊겨 새로 받지 못했을 뿐이면 로그인이 풀린 것으로 보지 않는다
  if (!data.session && signedIn()) throw Error('net');
  return data.session?.access_token ?? null;
}
export type Reply = Record<string, unknown> & { err?: string };
export async function rpc(fn: string, args: Record<string, unknown>): Promise<Reply> {
  const t = await token();
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: PUB, ...(t ? { authorization: `Bearer ${t}` } : {}) }, body: JSON.stringify(args), signal: AbortSignal.timeout(12_000) });
  if (!r.ok) throw Error('net');
  return r.json();
}
export type Provider = 'google' | 'kakao' | 'custom:naver';
export async function signIn(provider: Provider) {
  const { error } = await (await auth()).auth.signInWithOAuth({ provider: provider as 'google', options: { redirectTo: `${location.origin}/auth` } });
  if (error) throw error;
}
/** 로그인 화면에서 돌아왔을 때 */
export async function finishSignIn(): Promise<boolean> {
  const code = new URLSearchParams(location.search).get('code'); if (!code) return false;
  const { error } = await (await auth()).auth.exchangeCodeForSession(code); return !error;
}
export const signOut = async () => { await (await auth()).auth.signOut({ scope: 'local' }).catch(() => {}); try { localStorage.removeItem(AUTH); } catch { /* 저장 공간을 못 쓰는 폰 */ } };
export const MSG: Record<string, string> = {
  login: '로그인이 필요해요', many: '그룹은 10개까지 만들 수 있어요', full: '한 그룹에 12명까지 함께 쓸 수 있어요', name: '이미 있는 이름이에요', out: '이 그룹에 들어가 있지 않아요',
  code: '맞는 초대가 없어요. 코드를 다시 확인해 주세요', slow: '여러 번 틀려서 잠시 막았어요. 10분 뒤에 다시 해 주세요', in: '이미 들어와 있는 그룹이에요', owner: '그룹을 만든 사람만 할 수 있어요', gone: '이미 없어진 초대예요', bad: '적은 내용을 다시 확인해 주세요',
  net: '인터넷에 연결되지 않았어요. 잠시 뒤 다시 해 주세요', big: '기록이 너무 많아요. 담은 물건을 정리해 주세요',
};
