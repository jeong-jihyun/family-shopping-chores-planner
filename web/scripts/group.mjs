// 함께 쓰기 점검: 만든 사람(A)과 초대받은 사람(B)의 폰 두 대를 흉내 낸다.
// NEXT_PUBLIC_SALIM_API=http://localhost:4010 으로 빌드하고 fake-server.mjs를 켠 뒤 돌린다
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000', out = 'layout-check'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }), bad = [];
const last = [];
const phone = async () => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'Asia/Seoul' }), p = await ctx.newPage(); p.setDefaultTimeout(9000); last.push(p); p.on('pageerror', e => bad.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_INTERNET|Failed to load/.test(m.text()) && bad.push(m.text()));
  return { ctx, p, B: (n, o = {}) => p.getByRole('button', { name: n, exact: true, ...o }), T: s => p.getByText(s, { exact: true }), L: n => p.getByRole('link', { name: n, exact: true }), shot: async n => { await p.waitForTimeout(200); await p.screenshot({ path: `${out}/g-${n}.png` }); }, add: async t => { const q = p.getByLabel('물건 이름', { exact: true }); await q.fill(t); await q.press('Enter'); }, names: () => p.locator('.panel .li b').allInnerTexts() }; };
try {
const A = await phone(), Bb = await phone();
// A: 로그인 없이 쓰다가 초대하면 내 이름 → 로그인 → 코드. 적어 둔 것이 그대로 옮겨진다
await A.p.goto(base + '/shopping'); await A.add('우유 2'); await A.add('두부'); await A.L('사람').click(); await A.B('초대').click();
await A.B('초대 코드 만들기').click(); await A.T('이름을 적어 주세요').waitFor(); await A.p.getByLabel('여기서 쓸 내 이름').fill('아빠'); assert.equal(await A.p.locator('dialog input').count(), 1); await A.shot('invite'); await A.B('초대 코드 만들기').click();
await A.T('로그인').first().waitFor(); await A.shot('login'); await A.B('카카오로 계속하기').click(); await A.T('초대 코드 보내기').waitFor(); await A.p.locator('.code b').waitFor(); await A.shot('send');
const code = (await A.p.locator('.code b').innerText()), text = await A.p.locator('.msg p').innerText(); assert.match(code, /^[A-Z2-9]{3}-[A-Z2-9]{3}$/); assert.match(text, /아빠님이 살림당번 '우리집' 그룹에 초대했어요/); const link = text.match(/http\S+/)[0]; assert.match(await A.L('문자로 보내기').getAttribute('href'), /^sms:/);
await A.B('카카오톡으로 보내기').click(); await A.B('닫기').click(); await A.T(`코드 ${code}`).waitFor(); await A.shot('people');
// B: 링크로 들어온다. 로그인 없음
await Bb.p.goto(base + '/groups'); await Bb.B('초대 코드로 들어가기').click(); await Bb.p.locator('#j-code').fill('ZZZ-ZZZ'); await Bb.B('확인').click(); await Bb.p.getByText('맞는 초대가 없어요').waitFor(); await Bb.p.locator('#j-code').fill(code.toLowerCase()); await Bb.shot('code'); await Bb.B('확인').click();
await Bb.T('아빠님이 초대했어요').waitFor(); assert.equal(await Bb.p.locator('#j-name').inputValue(), ''); await Bb.B('들어가기').click(); await Bb.T('이름을 적어 주세요').waitFor(); await Bb.p.locator('#j-name').fill('둘째'); await Bb.shot('join'); await Bb.B('들어가기').click(); await Bb.p.waitForURL(base + '/'); await Bb.T('장 볼 것 2개').waitFor(); await Bb.shot('joined'); assert.equal(await Bb.B('로그인').count(), 0);
await A.p.locator('.panel').first().getByText('둘째').waitFor();
// 같은 이름을 적어도 막지 않고 번호를 붙인다. 다시 원래 이름으로 바꾼다
await A.B('둘째 이름 고치기').click(); await A.p.locator('#m-name').fill('아빠'); await A.B('저장').click(); await A.B('아빠 2 이름 고치기').click(); await A.shot('same'); await A.p.locator('#m-name').fill('둘째'); await A.B('저장').click(); await A.B('둘째 이름 고치기').waitFor();
await A.B('초대').click(); await A.shot('invite2'); await A.B('초대 코드 만들기').click(); await A.T('초대 코드 보내기').waitFor(); await A.B('닫기').click(); await A.B('초대 1 삭제').click(); await A.B('삭제').click(); await A.B('초대 1 삭제').waitFor({ state: 'detached' });
 await Bb.p.goto(link); await Bb.p.getByRole('alert').first().waitFor(); // 쓴 코드는 다시 못 쓴다
// 이름만 더하기: 코드 없이 두 폰에 보이고, 나중에 초대할 수도 있다
await A.B('사람 더하기').click(); await A.p.locator('#a-name').fill('이모'); await A.B('더하기').click(); await A.T('이모를 더했어요').waitFor(); await A.B('다 더했어요').click(); await A.T('이름만 더함').waitFor(); await A.shot('added'); await Bb.p.goto(base + '/people'); await Bb.p.getByRole('button', { name: '이모 이름 고치기' }).waitFor();
await A.B('이모에게 초대 보내기').click(); await A.p.locator('.code b').waitFor(); await A.B('닫기').click(); await A.B('이모 삭제').click(); await A.T('이모 초대를 삭제할까요?').waitFor(); await A.B('삭제').click(); await A.B('이모 삭제').waitFor({ state: 'detached' });
// 서로 바꾼 것이 보이고, 끊긴 동안 양쪽이 고친 것도 합쳐진다
await Bb.p.goto(base + '/shopping'); await A.L('장보기').click(); await Bb.add('계란 3'); await A.B('계란 3개 고치기').waitFor(); await A.p.getByRole('checkbox', { name: '두부 담음', exact: true }).click(); await Bb.p.getByRole('checkbox', { name: '두부 담음 취소' }).waitFor();
await Bb.ctx.setOffline(true); await Bb.add('바나나'); await Bb.B('우유 2개 고치기').click(); await Bb.p.getByLabel('메모 (선택)').fill('저지방'); await Bb.B('저장').click(); await Bb.p.getByText('인터넷이 끊겼어요').waitFor(); await Bb.shot('offline'); await A.add('대파'); await A.p.getByRole('checkbox', { name: '우유 담음', exact: true }).click(); await A.p.waitForTimeout(900);
await Bb.ctx.setOffline(false); await A.B('바나나 1개 고치기').waitFor(); await Bb.B('대파 1개 고치기').waitFor(); await A.T('저지방').waitFor(); await Bb.p.getByRole('checkbox', { name: '우유 담음 취소' }).waitFor(); assert.deepEqual((await A.names()).sort(), (await Bb.names()).sort());
// 되돌리기는 내가 한 것만
await Bb.B('계란 지우기').click(); await A.add('양파'); await Bb.B('양파 1개 고치기').waitFor(); await Bb.B('되돌리기').click(); await A.B('계란 3개 고치기').waitFor(); await Bb.B('양파 1개 고치기').waitFor();
// 집안일: 이름표를 더하고 나눈 뒤 B가 끝내면 A에 보인다
await A.L('집안일').click(); await A.L('집안일 시작하기').click(); await A.p.locator('#s-name').fill('할머니'); await A.B('3명으로 다음').click(); await A.B('둘이 살아요').click(); await A.B('다음').click(); await A.p.getByRole('group', { name: '저녁 설거지 담당' }).getByRole('button', { name: '둘째' }).click(); await A.p.getByRole('group', { name: '저녁 준비 담당' }).getByRole('button', { name: '아빠' }).click(); await A.B('5가지로 시작하기').click(); await A.p.waitForURL('**/chores');
await Bb.L('홈').click(); await Bb.p.getByRole('checkbox', { name: '저녁 설거지 끝냄' }).click(); await A.p.getByRole('checkbox', { name: '저녁 설거지 되돌리기' }).waitFor(); await A.shot('board');
// 룰렛: B가 뽑아 넣으면 A의 오늘 할 일에도 보인다
await Bb.L('집안일').click(); await Bb.L('룰렛').click(); await Bb.p.locator('.job').click(); await Bb.p.locator('#r-job').fill('베란다 청소'); await Bb.B('정하기').click(); await Bb.B('돌리기').click(); await Bb.p.getByRole('button', { name: /오늘 할 일로 넣기/ }).click(); await A.p.getByRole('checkbox', { name: '베란다 청소 끝냄' }).waitFor();
// 나누기: B가 정하면 A에게도 보인다
await Bb.p.goto(base + '/chores/split'); await Bb.p.getByRole('button', { name: /^둘째, .*몫 고치기/ }).click(); await Bb.B('조금 적게').click(); await Bb.B('확인').click(); await Bb.B('이대로 정하기').click(); await Bb.p.locator('dialog').getByRole('button', { name: /^다음 주만/ }).click(); await A.B('다음 주').click(); await A.T('담당을 정했어요').waitFor(); await A.B('이번 주').click(); await Bb.L('홈').click();
// 기능 끄기: 만든 사람만, B의 메뉴에서도 사라진다
await Bb.L('사람').click(); assert.ok(await Bb.p.getByRole('switch').first().isDisabled()); await A.L('사람').click(); await A.p.getByRole('switch', { name: /집안일/ }).click(); await A.T('집안일을 껐어요').waitFor(); await Bb.L('집안일').waitFor({ state: 'detached' }); await A.p.getByRole('switch', { name: /장보기/ }).click(); await A.T('기능은 하나 이상 켜 두어야 해요').waitFor(); await A.p.getByRole('switch', { name: /집안일/ }).click(); await Bb.L('집안일').waitFor();
// 새 그룹(직장), 그룹 바꾸기, 앱을 새로 열면 처음 만든 방
await A.L('내 그룹').first().click(); await A.B('새 그룹 만들기').click(); await A.shot('kinds'); await A.B(/직장/, { exact: false }).click(); await A.B('그룹 만들기').click(); await A.T('그룹 이름을 적어 주세요').waitFor(); await A.p.locator('#g-name').fill('개발 2팀'); await A.p.locator('#g-me').fill('정 과장'); await A.shot('new'); await A.B('그룹 만들기').click(); await A.p.waitForURL(base + '/'); await A.L('비품').waitFor(); await A.shot('work');
await A.L('비품').click(); await A.B('종이컵 추가').click(); await A.L('당번').click(); await A.L('당번 시작하기').click(); await A.B('나 혼자 시작하기').click(); await A.p.getByText('화분 물 주기').click(); await A.shot('duty'); await A.B('1가지로 시작하기').click(); await A.L('내 그룹').first().click(); await A.shot('groups'); assert.equal(await A.p.locator('.gc').count(), 2);
const A2 = await A.ctx.newPage(); await A2.goto(base + '/'); await A2.locator('.tb b', { hasText: '우리집' }).waitFor(); await A2.close();
// 새 폰에서 로그인하면 만든 그룹이 보인다. 로그아웃하면 치운다
const C = await phone(); await C.p.goto(base + '/'); await C.B('로그인').click(); await C.B('네이버로 계속하기').click(); await C.p.waitForURL('**/groups'); await C.p.locator('.gc').nth(1).waitFor(); assert.equal(await C.B('로그인').count(), 0); assert.equal(await C.p.locator('.gc').count(), 2); await C.L('설정').click(); await C.B('로그아웃').click(); await C.B('로그아웃').last().click(); await C.p.waitForURL('**/groups'); await C.p.getByText('이 폰에만 저장').waitFor(); assert.equal(await C.p.locator('.gc').count(), 1);
// 내보내면 B의 폰에서 사라지고 맡은 일은 담당 없음
await A.p.locator('.gc', { hasText: '우리집' }).click(); await A.L('사람').click(); await A.B('둘째 내보내기').click(); await A.shot('remove'); await A.B('내보내기').click(); await A.T('둘째를 내보냈어요').waitFor(); await Bb.T('우리집 그룹에서 나왔어요').waitFor(); await A.L('집안일').click(); await A.p.getByRole('button', { name: /^저녁 설거지, (둘째|담당 없음)/ }).waitFor();
// 그룹 지우기
await A.L('설정').click(); await A.B('그룹 지우기').click(); await A.shot('drop'); await A.B('지우기').click(); await A.p.waitForURL('**/groups'); await A.p.waitForTimeout(500); assert.equal(await A.p.locator('.gc').count(), 1);
// 기록이 있는 폰에서 로그인만 해도 서버에 저장된다(이름을 한 번 묻는다). 아무것도 없는 새 폰에서도 보인다
const D = await phone(); await D.p.goto(base + '/shopping'); await D.add('귤 4'); await D.B('로그인').click(); await D.shot('login2'); await D.B('카카오로 계속하기').click(); await D.T('로그인했어요').waitFor(); await D.B('저장하고 시작하기').click(); await D.T('이름을 적어 주세요').waitFor(); await D.p.locator('#a-name').fill('엄마'); await D.shot('save'); await D.p.locator('#a-name').press('Enter'); await D.p.waitForURL(base + '/'); await D.T('로그인했어요. 기록을 서버에 저장했어요').waitFor(); await D.T('귤').first().waitFor(); assert.equal(await D.B('로그인').count(), 0); await D.shot('saved');
assert.deepEqual(await D.p.evaluate(() => JSON.parse(localStorage['salim.home.v1']).items), []); const E = await phone(); await E.p.goto(base + '/'); await E.B('로그인').click(); await E.B('카카오로 계속하기').click(); await E.p.waitForURL('**/groups'); await E.p.locator('.gc', { hasText: '장 볼 것 1개' }).waitFor();
} catch (e) { for (const [i, p] of last.entries()) await p.screenshot({ path: `${out}/g-fail${i}.png` }).catch(() => {}); throw e; }
await b.close(); assert.deepEqual(bad, []); console.log('함께 쓰기 점검 문제 없음');
