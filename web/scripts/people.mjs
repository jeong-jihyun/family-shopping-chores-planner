// 이름만 적어 사람 더하기 점검 (로그인 없음)
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000', out = 'layout-check'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }), bad = [];
for (const w of [390, 320]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, timezoneId: 'Asia/Seoul' }), p = await ctx.newPage(), B = n => p.getByRole('button', { name: n, exact: true }), chips = () => p.locator('dialog .chip.who').allInnerTexts().then(a => a.map(t => t.replace(/\s+/g, ' ').trim().slice(1).trim()));
  p.setDefaultTimeout(9000); p.on('pageerror', e => bad.push(e.message)); p.on('console', m => m.type() === 'error' && bad.push(m.text()));
  const shot = async n => { await p.waitForTimeout(300); await p.screenshot({ path: `${out}/p-${n}-${w}.png` }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n); };
  // 룰렛에서 바로: 내 이름 → 함께할 사람 → 같은 이름은 번호 → 바로 돌릴 수 있다
  await p.goto(base + '/chores/spin'); await B('사람 더하기').click(); await B('정하기').click(); await p.getByText('이름을 적어 주세요').waitFor(); const i = p.locator('#a-name'); await i.fill('아빠'); await i.press('Enter'); await p.getByText('이제 함께할 사람을 적어 주세요').waitFor();
  await i.fill('엄마'); await i.press('Enter'); await p.getByText('엄마를 더했어요').waitFor(); assert.ok(await i.evaluate(e => e === document.activeElement)); await i.fill('엄마'); await B('더하기').click(); await p.locator('dialog .chip.who', { hasText: '엄마 2' }).waitFor(); assert.deepEqual(await chips(), ['아빠', '엄마', '엄마 2']); await p.getByText('엄마 2를 더했어요').waitFor(); await shot('add'); await B('다 더했어요').click(); assert.ok(await B('돌리기').isEnabled());
  await p.goto(base + '/people'); await p.locator('.panel').first().getByText('나, 그룹을 만든 사람').waitFor(); assert.equal(await p.getByText('이름만 더함').count(), 2); await shot('list'); await B('사람 더하기').click(); for (let n = 0; n < 9; n++) { await i.fill(`손님${n}`); await i.press('Enter'); await p.getByText(`손님${n}을 더했어요`).or(p.getByText('12명까지')).first().waitFor().catch(() => {}); } await p.getByText('한 그룹에 12명까지').waitFor(); await B('다 더했어요').click(); assert.equal(await B('사람 더하기').count(), 0);
  await B('손님8 삭제').click(); await B('떼기').click(); await B('사람 더하기').waitFor(); await ctx.close();
}
await b.close(); assert.deepEqual(bad, []); console.log('사람 더하기 점검 문제 없음');
