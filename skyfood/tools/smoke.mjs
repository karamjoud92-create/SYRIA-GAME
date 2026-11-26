// Drives skyfood/dist/index.html in a real browser: no console errors, Arabic and English, an edit
// that re-plans, a what-if scenario, add/remove a product, export/import. Writes three screenshots.
// The wrapped test page is left at skyfood/dist/_smoke.html (ignored by git).
import fs from 'node:fs';
import { createRequire } from 'node:module';
// Playwright may be installed globally (NODE_PATH) rather than in the project; require() finds both.
const { chromium } = createRequire(import.meta.url)('playwright');
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = fs.readFileSync(path.join(here, '../dist/index.html'), 'utf8');
const wrapped = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + dist + '</body></html>';
const tmp = path.join(here, '../dist/_smoke.html'); fs.writeFileSync(tmp, wrapped);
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
  const tiles = await page.$$eval('.tile .value', els => els.map(e => e.textContent));
  ok(tiles.length === 4 && /USD/.test(tiles[0]), name + ': four headline tiles, profit ' + tiles[0]);
  ok(await page.$('.banner') !== null, name + ': example-data banner shown');
  const bn = await page.$$eval('.bnrow .bnname', els => els.map(e => e.textContent));
  ok(bn.length >= 3, name + ': bottlenecks listed: ' + bn.slice(0, 3).join(' | '));
  ok((await page.$$('.cmp tbody tr')).length === 4, name + ': four department rows');
  const sw = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  ok(sw, name + ': no horizontal scroll');
  if (name === 'desktop') await page.screenshot({ path: path.join(shotDir, 'shot-sky-ar.png'), fullPage: true });

  // Edit: cut the grid in half under Departments. Profit must not rise.
  const profitBefore = tiles[0];
  await page.click('#tab-departments');
  await page.waitForSelector('details');
  await page.$$eval('details', ds => ds.forEach(d => d.open = true));
  await page.fill('#f_power_grid', '700');
  await page.waitForTimeout(600);
  await page.click('#tab-decision');
  await page.waitForSelector('.tile');
  ok(await page.$('.banner') === null, name + ': example banner gone after an edit');
  const tiles2 = await page.$$eval('.tile .value', els => els.map(e => e.textContent));
  ok(num(tiles2[0]) <= num(profitBefore) + 0.5, name + ': half the grid, profit ' + profitBefore + ' -> ' + tiles2[0]);
  const ops = await page.$$eval('.opstext', els => els.map(e => e.textContent));
  console.log('     power row: ' + ops[3]);

  // What-if
  await page.click('#tab-whatif');
  await page.click('input[data-scen="latepayer"]');
  await page.waitForSelector('.cmp');
  const rows = await page.$$eval('.cmp tbody tr', trs => trs.map(tr => tr.textContent.replace(/\s+/g, ' ')));
  ok(rows.length > 8, name + ': scenario table, first row: ' + rows[0].slice(0, 90));

  // Language toggle
  await page.click('#langbtn');
  ok((await page.getAttribute('html', 'dir')) === 'ltr' && (await page.textContent('#tab-decision')) === 'The decision', name + ': English, LTR');
  await page.click('#tab-decision'); await page.waitForSelector('.tile');
  if (name === 'desktop') await page.screenshot({ path: path.join(shotDir, 'shot-sky-en.png'), fullPage: true });
  if (name === 'phone') await page.screenshot({ path: path.join(shotDir, 'shot-sky-phone.png'), fullPage: false });

  // Add and remove a product
  await page.click('#tab-departments'); await page.$$eval('details', ds => ds.forEach(d => d.open = true));
  const n0 = (await page.$$('button[data-act="rmprod"]')).length;
  await page.click('button[data-act="addprod"]'); await page.waitForTimeout(100);
  const n1 = (await page.$$('button[data-act="rmprod"]')).length;
  await page.click('button[data-act="rmprod"][data-i="' + (n1 - 1) + '"]'); await page.waitForTimeout(100);
  const n2 = (await page.$$('button[data-act="rmprod"]')).length;
  ok(n1 === n0 + 1 && n2 === n0, name + ': add and remove a product (' + n0 + ' -> ' + n1 + ' -> ' + n2 + ')');

  // Export / import round trip, then a bad paste
  await page.click('#tab-data');
  const json = await page.inputValue('#exportbox');
  ok(JSON.parse(json).power.grid === 700, name + ': export carries the edit');
  await page.fill('#importbox', json.replace('"grid": 700', '"grid": 2000'));
  await page.click('button[data-act="import"]'); await page.waitForSelector('.tile');
  const tiles3 = await page.$$eval('.tile .value', els => els.map(e => e.textContent));
  ok(num(tiles3[0]) >= num(tiles2[0]) - 0.5, name + ': import re-planned, profit ' + tiles2[0] + ' -> ' + tiles3[0]);
  await page.click('#tab-data'); await page.fill('#importbox', 'not json'); await page.click('button[data-act="import"]');
  ok((await page.textContent('#importmsg')).length > 0, name + ': bad paste is refused politely');
  ok(errors.length === 0, name + ': no console errors' + (errors.length ? ': ' + errors.join(' / ') : ''));
  await page.close();
}
await browser.close();
console.log(fails ? fails + ' FAILED' : 'smoke passed');
process.exit(fails ? 1 : 0);
