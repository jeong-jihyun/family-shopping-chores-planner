// 집안일 흐름 점검. 날짜에 따라 결과가 달라지므로 시계를 2026-12-21(월)부터 움직이며 본다
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000', out = 'layout-check'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'Asia/Seoul' }), p = await ctx.newPage(), bad = [];
p.on('pageerror', e => bad.push(e.message)); p.on('console', m => m.type() === 'error' && bad.push(m.text()));
const day = async s => { await p.clock.setFixedTime(new Date(`${s}+09:00`)); }, B = (n, o = {}) => p.getByRole('button', { name: n, exact: true, ...o }), C = n => p.getByRole('checkbox', { name: n, exact: true }), T = s => p.getByText(s, { exact: true });
const shot = async n => { await p.waitForTimeout(150); await p.screenshot({ path: `${out}/c-${n}.png` }); };
await day('2026-12-21T08:00:00'); await p.goto(base + '/chores'); await T('집안일을 몇 개만 먼저 넣어 보세요').waitFor(); await shot('empty'); await p.getByRole('link', { name: '집안일 시작하기' }).click();
await B('이름을 먼저 적어 주세요').waitFor(); const nm = p.locator('#s-name'); for (const n of ['아빠', '엄마', '첫째']) { await nm.fill(n); await nm.press('Enter'); }
await nm.fill('엄마'); await nm.press('Enter'); await T('엄마 2').waitFor(); await B('엄마 2 빼기').click(); await nm.fill('둘째'); await shot('start1'); await B('4명으로 다음').click();
await B('아이와 살아요').click(); await shot('start2'); await B('다음').click();
for (const [c, w] of [['저녁 준비', '엄마'], ['저녁 설거지', '아빠'], ['청소기 돌리기', '첫째'], ['분리수거', '아빠'], ['빨래 돌리기', '엄마'], ['현관 정리', '둘째']]) await p.getByRole('group', { name: `${c} 담당` }).getByRole('button', { name: w }).click();
await shot('start3'); await B('7가지로 시작하기').click(); await p.waitForURL('**/chores'); await T('12월 21일 월요일').waitFor();
await p.getByRole('button', { name: /^저녁 설거지, 아빠/ }).waitFor(); await C('저녁 설거지 끝냄').click(); await C('저녁 설거지 되돌리기').waitFor(); await B('되돌리기').click(); await C('저녁 설거지 끝냄').click();
// 토요일: 지난 일(내 것 + 담당 없음)만, 끝냄과 건너뛰기
await day('2026-12-26T16:00:00'); await p.goto(base + '/'); await T('아빠, 오늘 2개 남았어요').waitFor(); await T('지난 일 6개').waitFor(); await shot('home'); await B('모두 건너뛰기').click(); assert.equal(await p.getByText(/^지난 일 \d/).count(), 1); await B('되돌리기').click(); await B('나머지 3개 보기').click();
await B('수요일 분리수거 건너뛰기').click(); await B('화요일 저녁 설거지 끝냄').click(); await T('지난 일 4개').waitFor(); assert.equal(await p.locator('.late').getByText('저녁 준비').count(), 0);
await C('분리수거 끝냄').click(); await T('아빠, 오늘 1개 남았어요').waitFor();
// 요일판: 이번만 담당 바꾸기, 끝낸 사람 바꾸기
await p.goto(base + '/chores'); await shot('board'); await p.getByRole('button', { name: /^청소기 돌리기, 첫째/ }).click(); await shot('task'); await p.locator('dialog').getByRole('button', { name: '둘째' }).click(); await p.getByRole('button', { name: /^청소기 돌리기, 둘째/ }).waitFor();
await C('저녁 준비 끝냄').click(); await p.getByRole('button', { name: /^저녁 준비, 엄마/ }).click(); await p.locator('dialog').getByRole('button', { name: '아빠' }).click(); await p.getByRole('button', { name: /^저녁 준비, 아빠/ }).waitFor();
await B('다음 주').click(); await p.getByRole('button', { name: '1월 2일 토요일', exact: true }).click(); await p.getByRole('button', { name: /^청소기 돌리기, 첫째/ }).waitFor(); assert.equal(await p.locator('.panel [role=checkbox]').count(), 0); await B('이번 주').click();
// 추가, 요일마다 다르게, 고치기
await B('추가').click(); await B('추가', { exact: true }).last().click(); await T('집안일 이름을 적어 주세요').waitFor(); await p.locator('#c-name').fill('강아지 산책'); await p.locator('#c-name').press('Enter'); await T('요일을 하나 이상 골라 주세요').waitFor();
await B('토요일').click(); await B('일요일').click(); await p.getByText('요일마다 다르게').click(); await p.getByRole('group', { name: '일요일 담당' }).getByRole('button', { name: '첫째' }).click(); await shot('edit'); await p.locator('dialog form .btn.w').first().click();
await p.getByRole('button', { name: /^강아지 산책, 아빠/ }).waitFor(); await p.getByRole('button', { name: '12월 27일 일요일', exact: true }).click(); await p.getByRole('button', { name: /^강아지 산책, 첫째/ }).waitFor();
await p.goto(base + '/chores/list'); await shot('list'); await p.getByRole('button', { name: /^분리수거/ }).click(); await B('집안일 지우기').click(); assert.equal(await p.getByRole('button', { name: /^분리수거/ }).count(), 0);
await p.goto(base + '/chores/log'); await T('함께 4개를 끝냈어요').waitFor(); await T('분리수거').waitFor(); await shot('log'); await B('지난주').click(); await T('이 주에는 끝낸 일이 없어요').waitFor();
// 이름표 떼기 → 담당 없음, 기록은 유지
await p.goto(base + '/people'); await shot('family'); await B('엄마 삭제').click(); await B('떼기').click(); await T('엄마 이름표를 뗐어요').waitFor(); await p.goto(base + '/chores'); await p.getByRole('button', { name: /^빨래 돌리기, 담당 없음/ }).waitFor(); await shot('loose');
// 켜 둔 채 자정이 지나면 날짜가 바뀌고, 다음 주에는 지난주 일을 묻지 않는다
await p.goto(base + '/'); await day('2026-12-28T00:01:00'); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.getByText('12월 28일 월요일').waitFor(); assert.equal(await p.getByText(/^지난 일/).count(), 0);
await p.goto(base + '/settings'); await p.locator('#ws').selectOption('6'); await p.goto(base + '/chores'); await T('12월 27일부터 1월 2일').waitFor();
await b.close(); assert.deepEqual(bad, []); console.log('집안일 점검 문제 없음');
