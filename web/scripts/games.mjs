// 사다리·카드·캡슐 점검. 그림이 가리키는 사람과 뽑혔다고 알린 사람이 같은지, 오늘 할 일에 들어가는지 본다
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000', out = 'layout-check'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }), bad = [], N = ['아빠', '엄마', '첫째', '둘째', '할머니', '할아버지', '외할머니', '이모', '삼촌', '고모부', '막내', '김수한무거북이'];
const open = async (w, h, n, o = {}) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, timezoneId: 'Asia/Seoul', ...o }), p = await ctx.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => bad.push(e.message)); p.on('console', m => m.type() === 'error' && bad.push(m.text()));
  await p.addInitScript(names => { if (!localStorage['salim.home.v1']) localStorage['salim.home.v1'] = JSON.stringify({ v: 1, house: '우리집', items: [], favs: [], bought: [], members: names.map((n, i) => ({ id: `m${i}`, name: n, color: i % 6 })), me: 'm0', chores: [], marks: {}, moves: {}, weekStart: 0 }); }, N.slice(0, n)); await p.goto(base + '/chores/spin'); return p; };
const shot = async (p, n, ms = 350) => { await p.waitForTimeout(ms); await p.screenshot({ path: `${out}/k-${n}.png` }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `가로 넘침 ${n}`); };
const B = (p, n) => p.getByRole('button', { name: n, exact: true }), won = async p => (await p.locator('.win b').innerText()).replace(/[이가] 뽑혔어요$/, ''), job = async p => { await p.locator('.job').click(); await p.locator('#r-job').fill('베란다 청소'); await p.locator('#r-job').press('Enter'); };
// 뽑힌 사람의 선이 노란 칸에 닿는지: 진한 선의 끝 x와 당첨 칸의 가운데 x
const hitLadder = p => p.evaluate(() => { const l = document.querySelector('.ln.on:not(.dim)'), e = l.getPointAtLength(l.getTotalLength()), s = l.getPointAtLength(0), r = [...document.querySelectorAll('.lad rect')].find(x => x.getAttribute('fill') === '#FFD45E'), c = Number(r.getAttribute('x')) + Number(r.getAttribute('width')) / 2; return [Math.abs(c - e.x), Math.round(s.x)]; });
const p = await open(390, 844, 4); await job(p);
await B(p, '사다리').click(); await shot(p, 'ladder0'); await B(p, '사다리 타기').click(); assert.ok(await B(p, '카드').isDisabled()); await shot(p, 'ladder1', 1500); await B(p, '다시 뽑기').waitFor(); await shot(p, 'ladder2');
for (let i = 0; i < 3; i++) { const [d, x] = await hitLadder(p); assert.ok(d < 0.6, `사다리 끝 ${d}`); assert.equal(await won(p), N[Math.round((x - 56) / 76)]); if (i < 2) { await B(p, '다시 뽑기').click(); await B(p, '뽑는 중').waitFor(); await B(p, '다시 뽑기').waitFor(); } }
await B(p, '카드').click(); await B(p, '카드 섞기').click(); await p.getByText('아빠 차례예요').waitFor(); await shot(p, 'card0');
let seen = 0; for (let i = 0; i < 4 && !(await p.locator('.ft.hit').count()); i++) { await p.locator('.cd2').nth(i).click(); if (!(await p.locator('.ft.hit').count())) { seen++; await p.getByText(`${N[i + 1]} 차례예요`).waitFor(); if (seen === 1) await shot(p, 'card1', 700); } } await B(p, '다시 뽑기').waitFor(); assert.equal(await p.locator('.ft.hit small').innerText(), await won(p)); await shot(p, 'card2');
await B(p, '다시 뽑기').click(); await B(p, '남은 카드 한꺼번에 뒤집기').click(); await p.getByText('누가 뽑았을까요?').waitFor(); await B(p, '다시 뽑기').waitFor(); assert.equal(await p.locator('.cd2.op').count(), 4); assert.equal(await p.locator('.ft.hit small').innerText(), await won(p));
await B(p, '캡슐').click(); await shot(p, 'caps0'); await B(p, '손잡이 돌리기').click(); await shot(p, 'caps1', 700); await B(p, '다시 뽑기').waitFor(); await shot(p, 'caps2'); const w = await won(p); assert.equal(await p.locator('.fall text').textContent(), w[0]);
await B(p, `${w}의 오늘 할 일로 넣기`).click(); await p.getByText(`${w}의 오늘 할 일에 넣었어요`).waitFor(); await p.goto(base + '/chores'); await p.getByRole('button', { name: `베란다 청소, ${w}, 자세히` }).waitFor(); await p.getByText('뽑기로 정한 일').waitFor(); await shot(p, 'put');
// 중간에 게임을 바꿔도 앞 게임의 결과가 튀어나오지 않는다
await p.goto(base + '/chores/spin'); await job(p); await B(p, '카드').click(); await B(p, '카드 섞기').click(); await p.locator('.cd2').first().waitFor(); await B(p, '룰렛').click(); await B(p, '돌리기').waitFor(); await p.waitForTimeout(1200); assert.equal(await p.locator('.win').count(), 0);
// 여러 크기와 인원
for (const [wd, h, n] of [[320, 700, 4], [390, 844, 2], [390, 844, 7], [390, 844, 12], [884, 1104, 4], [1440, 900, 12]]) { const x = await open(wd, h, n, { reducedMotion: 'reduce' }); await job(x); for (const [g, go] of [['사다리', '사다리 타기'], ['카드', '카드 섞기'], ['캡슐', '손잡이 돌리기']]) { await B(x, g).click(); await B(x, go).click(); if (g === '카드') await B(x, '남은 카드 한꺼번에 뒤집기').click(); await B(x, '다시 뽑기').waitFor(); if (g === '사다리') assert.ok((await hitLadder(x))[0] < 0.6); await shot(x, `${wd}-${n}-${g === '사다리' ? 'l' : g === '카드' ? 'c' : 'k'}`); } await x.close(); }
await b.close(); assert.deepEqual(bad, []); console.log('뽑기 게임 점검 문제 없음');
