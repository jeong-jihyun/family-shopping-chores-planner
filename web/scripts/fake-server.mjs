// 시험용 서버: Supabase처럼 함수 호출과 로그인을 받는다. node scripts/fake-server.mjs (4010번)
// 로그인은 누르면 바로 되는 가짜다. 실제 저장소와 로그인에는 연결하지 않는다
import { createServer } from 'node:http';
import { open } from './fake-db.mjs';
const { rpc } = await open(), b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), UID = '00000000-0000-4000-8000-00000000000a';
const session = () => { const exp = Math.floor(Date.now() / 1000) + 3600; return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: UID, exp, role: 'authenticated' })}.x`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r', user: { id: UID, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01' } }; };
createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), head = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': '*', 'content-type': 'application/json' };
  if (q.method === 'OPTIONS') return r.writeHead(204, head).end();
  let body = ''; for await (const c of q) body += c;
  if (u.pathname === '/auth/v1/authorize') { const to = new URL(u.searchParams.get('redirect_to')); to.searchParams.set('code', 'ok'); return r.writeHead(302, { location: to.href }).end(); }
  if (u.pathname === '/auth/v1/token') return r.writeHead(200, head).end(JSON.stringify(session()));
  const fn = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1]; if (!fn) return r.writeHead(404, head).end('{}');
  const jwt = q.headers.authorization?.split('.')[1], user = jwt ? JSON.parse(Buffer.from(jwt, 'base64url')).sub : '';
  try { r.writeHead(200, head).end(JSON.stringify(await rpc(fn, JSON.parse(body), { user }))); } catch (e) { console.error(fn, e.message); r.writeHead(400, head).end(JSON.stringify({ message: e.message })); }
}).listen(4010, () => console.log('fake 4010'));
