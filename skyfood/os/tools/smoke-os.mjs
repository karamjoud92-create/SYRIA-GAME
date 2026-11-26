// Drives skyfood/dist/control.html in a real browser, desktop and phone, both languages.
// Leaves skyfood/dist/_smoke-os.html behind (ignored by git) and writes three screenshots.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = fs.readFileSync(path.join(here, '../../dist/control.html'), 'utf8');
const wrapped = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + dist + '</body></html>';
const tmp = path.join(here, '../../dist/_smoke-os.html'); fs.writeFileSync(tmp, wrapped);
const csvPath = path.join(here, '../../dist/_smoke-orders.csv');
fs.writeFileSync(csvPath, 'Customer,Item,Unit Price,Qty,Confirmed\nAleppo,Triangle cheese,29.5,"1,200",400\nHoms,Makdous,70,45,20\nPalmyra,Apricot jam,33,40,\n');
const shotDir = process.env.SHOT_DIR || path.join(here, '../../dist');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const num = s => parseFloat(String(s).replace(/[^0-9.\-]/g, ''));
const browser = await chromium.launch();
for (const [name, vp] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + tmp);
  await page.waitForSelector('.tile', { timeout: 30000 });
  ok((await page.getAttribute('html', 'dir')) === 'rtl', name + ': opens in Arabic, RTL');
  await page.waitForFunction(() => window.SKY_DEBUG && window.SKY_DEBUG.stage === 'done', null, { timeout: 60000 });
  ok(await page.evaluate(() => window.SKY_DEBUG.worker), name + ': solver runs in a Web Worker');
  const tiles = await page.$$eval('.tile .value', els => els.map(e => e.textContent));
  ok(tiles.length === 4 && /USD/.test(tiles[0]), name + ': four headline tiles, profit ' + tiles[0]);
  ok((await page.textContent('.lead')).length > 40, name + ': the week in one sentence');
  const cards = await page.$$('.card:not(.decided)');
  ok(cards.length >= 2, name + ': ' + cards.length + ' decision cards');
  ok((await page.$$('.bnrow')).length >= 2, name + ': what is in the way listed');
  ok((await page.$$('.chip')).length === 7, name + ': seven department chips');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), name + ': no horizontal scroll');
  if (name === 'desktop') await page.screenshot({ path: path.join(shotDir, 'shot-os-home-ar.png'), fullPage: true });
  // Decide: pick the second option of the first card, see it marked decided and the plan recomputed.
  const before = tiles[0];
  const opts = await cards[0].$$('button.opt');
  const optText = (await opts[1].textContent()).replace(/\s+/g, ' ').slice(0, 40);
  await opts[1].click();
  await page.waitForSelector('.card.decided');
  await page.waitForFunction(() => window.SKY_DEBUG && window.SKY_DEBUG.stage !== 'done', null, { timeout: 10000 });
  await page.waitForFunction(() => window.SKY_DEBUG && window.SKY_DEBUG.stage === 'done', null, { timeout: 60000 });
  const afterDecide = await page.$$eval('.tile .value', els => els[0].textContent);
  ok((await page.$$('.card.decided')).length === 1 && afterDecide !== before, name + ': a decision changes the plan (profit ' + before + ' -> ' + afterDecide + ' after "' + optText + '")');
  await page.click('button[data-act="undo"]');
  await page.waitForFunction(() => document.querySelectorAll('.card.decided').length === 0);
  ok(true, name + ': undo works');
  // Details and money tabs render
  await page.click('#tab-details'); await page.waitForSelector('.map svg');
  ok((await page.$$('.map svg path')).length === 14 && (await page.$$('table.plan')).length >= 2, name + ': details: map with 14 governorates, make and ship tables');
  await page.click('#tab-money'); await page.waitForSelector('.flow');
  ok((await page.$$('.flowrow')).length >= 5, name + ': money flow rendered');
  // Sales hands in: paste from Excel
  await page.selectOption('#rolesel', 'sales');
  await page.waitForSelector('.deptTitle');
  await page.click('button[data-act="opends"][data-ds="orders"][data-mode="paste"]');
  await page.fill('textarea[data-paste="orders"]', 'المنطقة\tالمنتج\tالسعر\tالكمية\tملتزم\nحلب\tجبنة مثلثات\t29\t١٥٠\t80\nحمص\tمكدوس\t70\t50\t20\n');
  await page.click('button[data-act="readpaste"][data-ds="orders"]');
  await page.waitForSelector('.preview table');
  const pvRows = await page.$$eval('.preview tbody tr', trs => trs.length);
  ok(pvRows === 2, name + ': pasted Arabic sheet previewed, ' + pvRows + ' rows');
  await page.click('button[data-act="pvconfirm"][data-ds="orders"]');
  await page.waitForSelector('.pill.good');
  ok(true, name + ': preview confirmed, orders ready to hand in');
  // Upload a CSV with foreign headers for the terms dataset? Use orders again via file upload on a fresh draft of credit? Use "orders" upload on a different dept: do it for production lines.
  await page.setInputFiles('input[data-upload="orders"]', csvPath);
  await page.waitForSelector('.preview table');
  const created = await page.$eval('.preview', el => el.textContent);
  ok(/Palmyra|تدمر/i.test(created) || /Palmyra/.test(created), name + ': CSV upload previewed with a new region named');
  await page.click('button[data-act="pvconfirm"][data-ds="orders"]');
  await page.waitForTimeout(200);
  // Type it: open the grid for payment terms, change one value, use rows
  await page.click('button[data-act="opends"][data-ds="terms"][data-mode="type"]');
  await page.waitForSelector('table.edit');
  const firstPct = await page.$('table.edit input[type="number"]');
  await firstPct.fill('75');
  await page.click('button[data-act="griddone"]');
  await page.waitForSelector('.preview table');
  await page.click('button[data-act="pvconfirm"][data-ds="terms"]');
  await page.waitForTimeout(200);
  await page.fill('#handnote', 'test note');
  await page.click('button[data-act="handin"]');
  await page.waitForSelector('.banner.good');
  await page.waitForFunction(() => window.SKY_DEBUG && window.SKY_DEBUG.stage === 'done', null, { timeout: 60000 });
  ok(true, name + ': handed in; plan recomputed');
  // Back to GM: chip shows handed in, example banner gone, Aleppo demand changed in data
  await page.selectOption('#rolesel', 'gm');
  await page.waitForSelector('.chip');
  ok((await page.$$('.chip.ok')).length === 1 && (await page.$('.banner')) === null, name + ': GM sees Sales handed in and the example banner is gone');
  const exported = await page.evaluate(() => JSON.parse(localStorage.getItem('sky-control-v1')));
  const aleppo = exported.base.regions.find(r => r.id === 'aleppo');
  ok(aleppo.d.tri.demand === 1200 && aleppo.d.tri.min === 400 && exported.base.regions.some(r => /palmyra/.test(r.id)) && exported.base.regions[0].cashShare === 0.75, name + ': hand-in applied: Aleppo 1200/400 from CSV, Palmyra created, Damascus pays 75% on delivery');
  // Hand-in code round trip through Data -> Receive on a reset room
  await page.selectOption('#rolesel', 'sales'); await page.waitForSelector('.deptTitle');
  const code = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('sky-control-v1')).handins.sales));
  await page.selectOption('#rolesel', 'gm'); await page.click('#tab-data'); await page.waitForSelector('#recvbox');
  await page.click('button[data-act="reset"]'); await page.waitForSelector('.tile');
  await page.click('#tab-data'); await page.fill('#recvbox', code); await page.click('button[data-act="receive"]');
  await page.waitForSelector('#recvmsg.good-t');
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('sky-control-v1')).base.regions.find(r => r.id === 'aleppo').d.tri.demand);
  ok(after === 1200, name + ': a hand-in code received on a fresh room applies (Aleppo ' + after + ')');
  // What if
  await page.click('#tab-whatif'); await page.click('input[data-scen="powercut"]');
  await page.waitForFunction(() => document.querySelectorAll('.cmp').length === 2 && document.querySelectorAll('.cmp tbody tr').length > 10, null, { timeout: 90000 });
  ok(true, name + ': what-if comparison rendered (' + (await page.$$('.cmp tbody tr')).length + ' rows)');
  // English
  await page.click('#langbtn');
  ok((await page.getAttribute('html', 'dir')) === 'ltr' && (await page.textContent('#tab-home')) === 'This week', name + ': English, LTR');
  await page.click('#tab-home'); await page.waitForSelector('.tile');
  if (name === 'desktop') await page.screenshot({ path: path.join(shotDir, 'shot-os-home-en.png'), fullPage: true });
  if (name === 'phone') await page.screenshot({ path: path.join(shotDir, 'shot-os-phone.png'), fullPage: false });
  await page.click('#tab-depts'); await page.waitForSelector('.deptgrid');
  ok((await page.$$('.dept')).length === 7, name + ': departments page lists seven departments with requests');
  ok(errors.length === 0, name + ': no console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' / ') : ''));
  await ctx.close();
}
await browser.close();
console.log(fails ? fails + ' FAILED' : 'smoke passed');
process.exit(fails ? 1 : 0);
