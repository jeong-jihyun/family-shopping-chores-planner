// 실제 사용 흐름 점검: npm start 를 켠 뒤 `npm run check:flow` (다른 주소는 뒤에 붙인다)
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000', out = 'layout-check';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await ctx.newPage(), bad = [];
p.on('pageerror', e => bad.push(e.message)); p.on('console', m => m.type() === 'error' && bad.push(m.text()));
const T = s => p.getByText(s, { exact: true }), B = n => p.getByRole('button', { name: n, exact: true }), names = () => p.locator('.panel .li b').allInnerTexts();
await p.goto(base + '/'); await T('장 볼 것이 없어요').waitFor(); for (const s of await p.locator('.sheet > span > svg').all()) assert.ok((await s.boundingBox()).width < 40, '자석 크기');
await p.screenshot({ path: `${out}/f-empty.png` });
await p.goto(base + '/shopping'); const q = p.getByLabel('물건 이름', { exact: true });
for (const t of ['대파', '삼겹살 2', '두부 2', '주방 세제', '바나나']) { await q.fill(t); await q.press('Enter'); }
await B('우유 추가').click(); await B('계란 추가').click(); assert.equal((await names()).length, 7);
await q.fill('우유 2'); await q.press('Enter'); assert.ok((await names()).includes('우유 3개')); await B('되돌리기').click(); assert.ok((await names()).includes('우유 1개'));
await q.fill('  '); await q.press('Enter'); await T('물건 이름을 적어 주세요').waitFor();
await B('삼겹살 지우기').click(); assert.equal((await names()).length, 6); await B('되돌리기').click(); assert.equal((await names()).length, 7);
// 자동완성: 누르면 바로 추가, 화살표와 Enter, Esc
await q.fill('ㅎㅈ 2'); await p.screenshot({ path: `${out}/f-suggest.png` }); await p.getByRole('option', { name: '휴지' }).click(); assert.ok((await names()).includes('휴지 2개')); assert.equal(await q.inputValue(), ''); await B('되돌리기').click();
await q.fill('참'); await p.locator('[role=option]').first().waitFor(); await q.press('Escape'); assert.equal(await p.locator('[role=option]').count(), 0);
await q.fill('참기'); await q.press('ArrowDown'); await q.press('Enter'); assert.ok((await names()).includes('참기름 1개')); await B('되돌리기').click(); assert.equal((await names()).length, 7);
// 자주 사는 물건 등록, 순서, 빼기
await B('편집').click(); const fq = p.getByLabel('등록할 물건 이름'); await fq.fill('우유'); await B('등록').click(); await T('이미 있는 물건이에요').waitFor();
await fq.fill('ㅇㅇ'); await p.getByRole('option', { name: '오이' }).waitFor(); assert.equal(await p.getByRole('option', { name: '우유' }).count(), 0);
await fq.fill('들기'); await p.screenshot({ path: `${out}/f-favadd.png` }); await p.getByRole('option', { name: '들기름' }).click(); await B('들기름 위로').click(); await B('라면 빼기').click(); await B('되돌리기').click(); await B('라면 빼기').click(); await p.screenshot({ path: `${out}/f-fav.png` });
await B('다 했어요').click(); await B('들기름 추가').waitFor(); assert.equal(await B('라면 추가').count(), 0);
await B('우유 1개 고치기').click(); await p.getByLabel('수량').fill('0'); await B('저장').click(); await T('수량은 1부터 99까지 적어 주세요').waitFor().catch(async () => { assert.ok(await p.locator('#i-qty:invalid').count(), '수량 0 막기'); });
await p.getByLabel('수량').fill('2'); await p.getByLabel('메모 (선택)').fill('저지방 1L'); await p.screenshot({ path: `${out}/f-edit.png` }); await B('저장').click(); assert.ok((await names()).includes('우유 2개'));
await B('대파 1개 고치기').click(); await p.keyboard.press('Escape'); assert.equal(await p.locator('dialog').count(), 0);
await B('대파 1개 고치기').click(); await p.getByText('자주 사는 물건에 두기').click(); await B('저장').click(); await B('대파 목록에서 빼기').waitFor();
await p.locator('.toast').waitFor({ state: 'detached' }); await p.screenshot({ path: `${out}/f-shopping.png` });
await p.goto(base + '/'); await T('장 볼 것이 7개 있어요').waitFor(); await p.screenshot({ path: `${out}/f-home.png` });
await p.goto(base + '/shopping/mart'); await p.getByText('삼겹살', { exact: true }).click(); await p.getByRole('checkbox', { name: '바나나 담음' }).click(); await T('5개 남았어요').waitFor(); await p.screenshot({ path: `${out}/f-mart.png` });
await p.reload(); await T('5개 남았어요').waitFor();
const p2 = await ctx.newPage(); await p2.goto(base + '/shopping'); await p2.getByRole('checkbox', { name: '두부 담음', exact: true }).click(); await T('4개 남았어요').waitFor(); await p2.close();
await B('장보기 마치기').click(); await p.waitForURL('**/shopping'); await p.getByText('4개는 목록에 남겨 뒀어요').waitFor(); assert.equal((await names()).length, 4);
await p.evaluate(() => { const h = JSON.parse(localStorage['salim.home.v1']); h.items[0].done = true; h.items[0].doneAt = '2020-01-01'; localStorage['salim.home.v1'] = JSON.stringify(h); }); await p.reload(); await T('3개 남음').waitFor();
await p.goto(base + '/settings'); await p.getByLabel(/그룹 이름/).fill('정자동집'); await p.keyboard.press('Enter'); await T('그룹 이름을 바꿨어요').waitFor();
await B('모든 기록 지우기').click(); await p.screenshot({ path: `${out}/f-reset.png` }); await B('지우기').click(); await B('되돌리기').click(); assert.equal(await p.getByLabel(/그룹 이름/).inputValue(), '정자동집');
await p.evaluate(() => { localStorage['salim.home.v1'] = '{깨짐'; }); await p.goto(base + '/'); await T('장 볼 것이 없어요').waitFor();
await b.close(); assert.deepEqual(bad, []); console.log('흐름 점검 문제 없음');
