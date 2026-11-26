// Drives skyfood/dist/distribution.html in a real browser. Leaves skyfood/dist/_smoke-dist.html behind (ignored by git).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = fs.readFileSync(path.join(here, '../dist/distribution.html'), 'utf8');
const wrapped = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + dist + '</body></html>';
const tmp = path.join(here, '../dist/_smoke-dist.html'); fs.writeFileSync(tmp, wrapped);
const shotDir = process.env.SHOT_DIR || path.join(here, '../dist');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const num = s => parseFloat(s.replace(/[^0-9.\-]/g, ''));
const browser = await chromium.launch();
for (const [name, vp] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + tmp);
  await page.waitForSelector('.tile');
  ok((await page.getAttribute('html', 'dir')) === 'rtl', name + ': opens in Arabic, RTL');
  await page.waitForSelector('.bnrow', { timeout: 20000 });
  const tiles = await page.$$eval('.tile .value', els => els.map(e => e.textContent));
  ok(tiles.length === 4 && /USD/.test(tiles[0]), name + ': four headline tiles, contribution ' + tiles[0]);
  ok((await page.$$('.map svg path')).length === 14, name + ': map has 14 governorates');
  ok((await page.$$('.plan tbody tr')).length === 8, name + ': eight regions on the board');
  const bn = await page.$$eval('.bnrow .bnname', els => els.map(e => e.textContent));
  ok(bn.length >= 2, name + ': bottlenecks: ' + bn.slice(0, 3).join(' | '));
  ok((await page.$$('.cmp tbody tr')).length === 4, name + ': four department rows');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), name + ': no horizontal scroll');
  if (name === 'desktop') await page.screenshot({ path: path.join(shotDir, 'shot-dist-ar.png'), fullPage: true });
  // Edit: take a refrigerated truck away. Contribution must not rise.
  const before = tiles[0];
  await page.click('#tab-inputs'); await page.waitForSelector('details');
  await page.$$eval('details', ds => ds.forEach(d => d.open = true));
  await page.fill('#f_trucks_reefer_count', '1');
  await page.waitForTimeout(700);
  await page.click('#tab-dispatch'); await page.waitForSelector('.tile');
  await page.waitForSelector('.bnrow', { timeout: 20000 });
  ok(await page.$('.banner') === null, name + ': example banner gone after an edit');
  const after = await page.$$eval('.tile .value', els => els.map(e => e.textContent));
  ok(num(after[0]) <= num(before) + 0.5, name + ': one reefer, contribution ' + before + ' -> ' + after[0]);
  // What-if
  await page.click('#tab-whatif');
  await page.click('input[data-scen="fuel30"]');
  await page.waitForSelector('.cmp', { timeout: 20000 });
  const rows = await page.$$eval('.cmp tbody tr', trs => trs.map(tr => tr.textContent.replace(/\s+/g, ' ')));
  ok(rows.length > 10, name + ': scenario table, first row: ' + rows[0].slice(0, 90));
  // Language
  await page.click('#langbtn');
  ok((await page.getAttribute('html', 'dir')) === 'ltr' && (await page.textContent('#tab-dispatch')) === 'The dispatch', name + ': English, LTR');
  await page.click('#tab-dispatch'); await page.waitForSelector('.tile');
  if (name === 'desktop') await page.screenshot({ path: path.join(shotDir, 'shot-dist-en.png'), fullPage: true });
  if (name === 'phone') await page.screenshot({ path: path.join(shotDir, 'shot-dist-phone.png'), fullPage: false });
  // Add/remove a region
  await page.click('#tab-inputs'); await page.$$eval('details', ds => ds.forEach(d => d.open = true));
  const n0 = (await page.$$('button[data-act="rmroute"]')).length;
  await page.click('button[data-act="addroute"]'); await page.waitForTimeout(150);
  const n1 = (await page.$$('button[data-act="rmroute"]')).length;
  await page.click('button[data-act="rmroute"][data-i="' + (n1 - 1) + '"]'); await page.waitForTimeout(150);
  const n2 = (await page.$$('button[data-act="rmroute"]')).length;
  ok(n1 === n0 + 1 && n2 === n0, name + ': add and remove a region (' + n0 + ' -> ' + n1 + ' -> ' + n2 + ')');
  // Export / import
  await page.click('#tab-data');
  const json = await page.inputValue('#exportbox');
  ok(JSON.parse(json).trucks.reefer.count === 1, name + ': export carries the edit');
  await page.fill('#importbox', 'not json'); await page.click('button[data-act="import"]');
  ok((await page.textContent('#importmsg')).length > 0, name + ': bad paste is refused politely');
  ok(errors.length === 0, name + ': no console errors' + (errors.length ? ': ' + errors.join(' / ') : ''));
  await page.close();
}
await browser.close();
console.log(fails ? fails + ' FAILED' : 'smoke passed');
process.exit(fails ? 1 : 0);
