// 마무리 기능 점검: 바꾸기 부탁(폰 두 대), 장보기 부탁 링크(로그인 없는 손님), 폰 알림(암호를 풀어 글까지), 인터넷 없이 열기
// 켜 둘 것: fake-server.mjs, 시험용으로 빌드한 next start(SALIM_PUSH_KEY, SALIM_PUSH_SINK=https://localhost:4443/, NODE_EXTRA_CA_CERTS)
import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import ece from 'http_ece';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000', out = 'layout-check', bad = [], last = []; mkdirSync(out, { recursive: true });
// 가짜 알림 서버: 받은 것을 폰의 열쇠로 풀어 본다
const got = [], phones = []; const sink = createServer({ key: readFileSync(process.env.SINK_KEY), cert: readFileSync(process.env.SINK_CERT) }, (q, r) => { const c = []; q.on('data', x => c.push(x)); q.on('end', () => { const b = Buffer.concat(c); for (const p of phones) try { got.push({ who: p.who, ttl: q.headers.ttl, auth: q.headers.authorization, ...JSON.parse(ece.decrypt(b, { version: 'aes128gcm', privateKey: p.key, authSecret: p.auth.toString('base64url') })) }); break; } catch { /* 다른 폰 것 */ } r.writeHead(201).end(); }); }).listen(4443);
const wake = async (tasks = false) => (await fetch(base + '/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tasks }) })).json();
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function phone(who, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'Asia/Seoul', locale: 'ko-KR', permissions: ['notifications'], ...opt }), p = await ctx.newPage(); p.setDefaultTimeout(9000); last.push(p); p.on('pageerror', e => bad.push(`${who} ${e.message}`));
  const key = createECDH('prime256v1'); key.generateKeys(); const auth = randomBytes(16); phones.push({ who, key, auth });
  const sub = { endpoint: `https://fcm.googleapis.com/fcm/send/${who}`, keys: { p256dh: key.getPublicKey('base64url'), auth: auth.toString('base64url') } };
  // 이 환경은 구글 알림 서버에 닿지 못하므로 '구독'만 흉내 낸다. 나머지는 실제 코드
  await ctx.addInitScript(sub => { if (!window.PushManager) return; const has = () => localStorage.getItem('t.sub') === '1', mk = k => ({ endpoint: sub.endpoint, options: { applicationServerKey: k ?? null }, toJSON: () => sub, unsubscribe: async () => { localStorage.removeItem('t.sub'); return true; } }); PushManager.prototype.getSubscription = async () => has() ? mk() : null; PushManager.prototype.subscribe = async o => { if (o.applicationServerKey.length !== 65) throw Error('key'); localStorage.setItem('t.sub', '1'); return mk(o.applicationServerKey.buffer); }; Notification.requestPermission = async () => 'granted'; Object.defineProperty(Notification, 'permission', { get: () => 'granted' }); }, sub);
  return { ctx, p, B: (n, o = {}) => p.getByRole('button', { name: n, exact: true, ...o }), T: s => p.getByText(s, { exact: true }), L: n => p.getByRole('link', { name: n, exact: true }), shot: async n => { await p.waitForTimeout(250); await p.screenshot({ path: `${out}/f-${n}.png` }); }, wide: async () => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) };
}
try {
const A = await phone('A'), Bb = await phone('B');
// 이 기기 그룹에서는 먼저 로그인하라고 알려 준다
await A.p.goto(base + '/shopping'); await A.B('장보기 부탁').click(); await A.p.getByText('목록을 서버에 저장해야').waitFor(); await A.B('닫기').click();
for (const t of ['우유 2', '두부', '바나나']) { await A.p.getByLabel('물건 이름', { exact: true }).fill(t); await A.p.getByLabel('물건 이름', { exact: true }).press('Enter'); }
await A.L('집안일').click(); await A.L('집안일 시작하기').click(); await A.p.locator('#s-name').fill('아빠'); await A.p.locator('#s-name').press('Enter'); await A.p.locator('#s-name').fill('엄마'); await A.p.locator('#s-name').press('Enter'); await A.B('2명으로 다음').click(); await A.B('둘이 살아요').click(); await A.B('다음').click();
await A.p.getByRole('group', { name: '저녁 설거지 담당' }).getByRole('button', { name: '아빠' }).click(); await A.p.getByRole('group', { name: '저녁 준비 담당' }).getByRole('button', { name: '엄마' }).click(); await A.B('5가지로 시작하기').click(); await A.p.waitForURL('**/chores');
await A.L('홈').click(); assert.equal(await A.T('폰 알림을 켤까요?').count(), 0); await A.p.getByRole('button', { name: '저녁 설거지 자세히' }).click(); assert.equal(await A.B('바꿔 달라고 부탁하기').count(), 0, '혼자 쓸 때는 없음'); await A.B('닫기').click();
await A.L('사람').click(); await A.B('엄마에게 초대 보내기').click(); await A.B('카카오로 계속하기').click(); await A.p.locator('.code b').waitFor(); const link = (await A.p.locator('.msg p').innerText()).match(/http\S+/)[0]; await A.B('닫기').click();
await Bb.p.goto(link); await Bb.B('들어가기').click(); await Bb.p.waitForURL(base + '/');
// 알림 켜기
await Bb.B('알림 켜기').click(); await Bb.T('알림을 켰어요').waitFor(); await Bb.T('폰 알림을 켤까요?').waitFor({ state: 'detached' });
await A.L('설정').click(); await A.p.getByRole('switch', { name: /^폰 알림/ }).click(); await A.T('알림을 켰어요').waitFor(); await A.shot('set'); await A.wide(); assert.equal(await A.B('하기 30분 전').getAttribute('aria-pressed'), 'true');
await A.B('아침에 한 번').click(); await A.p.getByLabel('아침 알림 시각').selectOption('6'); await A.T('아침 알림만 고른 시각에 보내요').waitFor(); await A.shot('set2'); await A.B('하기 30분 전').click();
for (const P of [A, Bb]) { if (P === Bb) await Bb.L('설정').click(); await P.p.getByRole('switch', { name: /조용한 시간/ }).click(); await P.p.getByLabel('조용한 시간 시작').waitFor({ state: 'detached' }); }
await A.B('시험 알림 받아 보기').click(); await A.p.getByText('곧 시험 알림이 와요').waitFor(); assert.deepEqual(await wake(), { sent: 1, failed: 0, gone: 0 }); assert.deepEqual([got[0].who, got[0].title], ['A', '알림이 잘 와요']); assert.match(got[0].auth, /^vapid t=.+, k=.+/); assert.equal((await wake()).sent, 0);
await A.L('돌아가기').or(A.B('돌아가기')).click(); await Bb.B('돌아가기').click();
// 바꾸기 부탁
await A.L('홈').click(); await A.p.getByRole('button', { name: '저녁 설거지 자세히' }).click(); await A.shot('task'); await A.B('바꿔 달라고 부탁하기').click(); await A.p.locator('.opt button').first().waitFor(); assert.match(await A.p.locator('.opt button').first().innerText(), /저녁 준비[\s\S]*오늘 18:30/); await A.p.getByLabel(/^이유/).fill('저녁에 약속이 있어요'); await A.shot('ask'); await A.wide(); await A.B('부탁 보내기').click(); await A.T('엄마에게 저녁 설거지').waitFor(); await A.p.evaluate(() => document.querySelector('.g2').scrollIntoView()); await A.shot('sent');
await Bb.T('아빠가 일을 바꾸고 싶어 해요').waitFor(); await Bb.T('“저녁에 약속이 있어요”').waitFor(); await Bb.p.evaluate(() => document.querySelector('.rcv').scrollIntoView()); await Bb.shot('recv'); await Bb.wide(); await wake(); assert.deepEqual([got[1].who, got[1].body], ['B', '아빠가 저녁 설거지와 저녁 준비를 바꾸고 싶어 해요']);
await A.p.evaluate(() => scrollTo(0, 0)); await A.p.getByRole('button', { name: '저녁 설거지 자세히' }).click(); await A.T('바꾸기 부탁의 답을 기다리고 있어요').waitFor(); await A.B('닫기').click();
await Bb.B('바꿀게요').click(); await Bb.T('담당을 바꿨어요').waitFor(); await Bb.p.getByRole('checkbox', { name: '저녁 설거지 끝냄' }).waitFor(); await A.T('엄마가 바꿔 줬어요').waitFor(); await A.p.getByRole('checkbox', { name: '저녁 준비 끝냄' }).waitFor(); await wake(); assert.deepEqual([got[2].who, got[2].body], ['A', '저녁 설거지는 엄마가 맡아요. 나는 저녁 준비를 맡아요']); await A.B('저녁 설거지 부탁 답 확인').click(); await A.T('보낸 부탁').waitFor({ state: 'detached' });
// 부탁만, 어려워요, 취소
await A.p.getByRole('button', { name: '저녁 준비 자세히' }).click(); await A.B('바꿔 달라고 부탁하기').click(); await A.p.getByRole('button', { name: /바꾸지 않고 부탁만/ }).click(); await A.B('부탁 보내기').click(); await Bb.T('아빠가 일을 부탁했어요').waitFor(); await Bb.p.evaluate(() => document.querySelector('.rcv').scrollIntoView()); await Bb.shot('recv2'); await Bb.B('이번엔 어려워요').click(); await A.T('엄마는 이번엔 어렵대요').waitFor(); await A.B('저녁 준비 부탁 답 확인').click();
await A.p.getByRole('button', { name: '저녁 준비 자세히' }).click(); await A.B('바꿔 달라고 부탁하기').click(); await A.B('부탁 보내기').click(); await Bb.p.locator('.rcv').waitFor(); await A.B('저녁 준비 부탁 취소').click(); await Bb.p.locator('.rcv').waitFor({ state: 'detached' });
// 장보기 부탁 링크: 로그인도 그룹도 없는 폰
await A.L('장보기').click(); await A.B('장보기 부탁').click(); await A.p.locator('.msg p').waitFor(); const text = await A.p.locator('.msg p').innerText(); assert.match(text, /^아빠님이 장보기를 부탁했어요\. 모두 3가지예요\.\nhttp/); await A.shot('share'); await A.wide(); await A.B('닫기').click(); await A.T('부탁 링크가 열려 있어요').waitFor(); await A.shot('shop');
const C = await phone('C'); await C.p.goto(text.match(/http\S+/)[0]); await C.T('아빠가 장보기를 부탁했어요').waitFor(); assert.equal(await C.p.locator('.nav a:visible').count(), 0); await C.p.getByRole('checkbox', { name: '우유 담음', exact: true }).click(); await C.T('2가지 남았어요. 담은 물건을 눌러 주세요').waitFor(); await C.shot('guest'); await C.wide(); await A.p.getByRole('checkbox', { name: '우유 담음 취소' }).waitFor(); await A.T('부탁받은 사람이 담았어요').waitFor();
await C.ctx.setOffline(true); await C.p.getByRole('checkbox', { name: '두부 담음', exact: true }).click(); await C.p.getByText('인터넷이 끊겼어요').waitFor(); await C.p.getByRole('checkbox', { name: '두부 담음', exact: true }).waitFor(); await C.ctx.setOffline(false);
await A.B('지금 닫기').click(); await A.T('부탁 링크를 닫았어요').waitFor(); await C.T('부탁 링크가 닫혔어요').waitFor({ timeout: 12000 }); await C.shot('closed');
// 알림을 누르면 그 그룹으로 열린다
await Bb.p.goto(base + got[1].url); await Bb.p.waitForURL(base + '/'); await Bb.p.locator('.tb b', { hasText: '우리집' }).waitFor();
// 인터넷 없이 열기: 받아 둔 뒤 끊고 앱을 새로 연다. 적은 것은 연결되면 합쳐진다
await A.p.evaluate(() => navigator.serviceWorker.ready); await A.p.waitForFunction(async () => { const k = await caches.keys(); if (!k.length) return false; const n = (await (await caches.open(k[k.length - 1])).keys()).map(r => new URL(r.url).pathname); return ['/', '/chores/split', '/people', '/settings', '/join', '/icon-192.png'].every(p => n.includes(p)); });
await A.p.close(); await A.ctx.setOffline(true); const q = await A.ctx.newPage(); last.push(q); q.setDefaultTimeout(9000); await q.goto(base + '/'); await q.getByText('인터넷이 끊겼어요').waitFor(); await q.waitForTimeout(300); await q.screenshot({ path: `${out}/f-off.png` });
for (const u of ['/shopping/mart', '/chores/spin', '/chores/split', '/people', '/settings']) { await q.goto(base + u); await q.locator('h1').first().waitFor(); assert.equal(new URL(q.url()).pathname, u); }
await q.goto(base + '/chores'); await q.getByRole('link', { name: '장보기', exact: true }).click(); await q.getByLabel('물건 이름', { exact: true }).fill('대파'); await q.getByLabel('물건 이름', { exact: true }).press('Enter'); await q.getByRole('button', { name: '대파 1개 고치기' }).waitFor(); await A.ctx.setOffline(false); await Bb.L('장보기').click(); await Bb.B('대파 1개 고치기').waitFor({ timeout: 12000 });
// 알림 끄기
await q.goto(base + '/settings'); await q.getByRole('switch', { name: /^폰 알림/ }).click(); await q.getByText('알림을 껐어요').waitFor();
// 아이폰 사파리: 홈 화면 추가 안내와 옮겨 갈 코드
const D = await phone('D', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' }); await D.ctx.addInitScript(() => { delete window.PushManager; }); await Bb.L('사람').click(); await Bb.B('초대').click(); await Bb.B('초대 코드 만들기').click(); await Bb.p.locator('.code b').waitFor(); await D.p.goto(base + '/join?c=' + (await Bb.p.locator('.code b').innerText()).replace('-', '')); await D.p.locator('#j-name').fill('이모'); await D.B('들어가기').click(); await D.p.waitForURL(base + '/'); await D.B('알림 켜기').click(); await D.T('아이폰은 먼저 이렇게 해요').waitFor(); await D.B('내 코드 보기').click(); await D.p.locator('.code b').waitFor(); await D.shot('ios'); await D.wide();
const code = (await D.p.locator('.code b').innerText()).replace('-', ''), E = await phone('E'); await E.p.goto(base + '/join?c=' + code); await E.p.locator('#j-name').waitFor(); assert.equal(await E.p.locator('#j-name').inputValue(), '이모'); await E.B('들어가기').click(); await E.p.waitForURL(base + '/'); await D.p.getByText('그룹에서 나왔어요').waitFor({ timeout: 12000 });
assert.deepEqual(bad, []); console.log('마무리 점검 문제 없음', got.map(g => g.title).join(' / '));
} catch (e) { console.error(e.message.slice(0, 900)); for (const [i, p] of last.entries()) await p.screenshot({ path: `${out}/f-err${i}.png` }).catch(() => {}); console.error(bad); process.exitCode = 1; }
await b.close(); sink.close(); sink.closeAllConnections?.();
