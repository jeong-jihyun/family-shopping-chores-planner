// 한글 조합 중 엔터 점검: 글자가 아직 '입력 중'일 때 엔터를 눌러도 한 번만 등록되는지
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }), p = await b.newPage({ viewport: { width: 390, height: 844 } });
const cdp = await p.context().newCDPSession(p), names = () => p.locator('.panel .li b').allInnerTexts();
const type = async s => { for (let i = 1; i <= s.length; i++) await cdp.send('Input.imeSetComposition', { text: s.slice(0, i), selectionStart: i, selectionEnd: i }); };
await p.goto(base + '/shopping'); const q = p.getByLabel('물건 이름', { exact: true });
await q.click(); await type('참기름'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
assert.deepEqual(await names(), ['참기름 1개'], '조합 중 엔터'); assert.equal(await q.inputValue(), ''); assert.ok(await q.evaluate(e => e === document.activeElement), '이어서 적기');
// 윈도우처럼 조합을 끝내는 엔터와 진짜 엔터가 잇달아 와도 한 번만
await type('간장'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
assert.deepEqual(await names(), ['간장 1개', '참기름 1개']); assert.equal(await p.getByText('물건 이름을 적어 주세요').count(), 0);
await q.fill('두부 2'); await q.press('Enter'); assert.ok((await names()).includes('두부 2개'), '영문·숫자 뒤 엔터');
await q.fill('ㅇㅇ'); await q.press('Enter'); assert.ok((await names()).includes('우유 1개'), '초성만 쓰고 엔터');
await p.getByRole('button', { name: '편집', exact: true }).click(); await p.getByLabel('등록할 물건 이름').click(); await type('참기름'); await p.keyboard.press('Enter');
await p.getByRole('button', { name: '참기름 위로' }).waitFor({ timeout: 3000 }); await p.getByRole('button', { name: '다 했어요' }).click();
await p.goto(base + '/'); await p.getByRole('button', { name: '추가', exact: true }).click(); await p.locator('#i-name').click(); await type('식초'); await p.keyboard.press('Enter'); await p.getByText('식초 1개를 적었어요').waitFor({ timeout: 3000 });
await p.goto(base + '/settings'); await p.locator('#house').fill(''); await type('정자동'); await p.keyboard.press('Enter'); await p.getByText('그룹 이름을 바꿨어요').waitFor({ timeout: 3000 });
await b.close(); console.log('한글 엔터 점검 문제 없음');
