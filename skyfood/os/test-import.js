// Importer checks: messy sheets in English and Arabic, templates round-trip, singles as name/value pairs.
const S = require('./src/schema.js');
const I = require('./src/import.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

// 1. A Sales sheet with its own headers, mixed case, thousands separators and a new region.
const D = S.sanitize(S.sampleData());
const csv = 'Customer,Item,Unit Price,Qty,Confirmed\nAleppo,Triangle cheese,29.5,"1,200",400\nHoms,Makdous 650g,70,45,20\nPalmyra,Apricot jam,33,40,\n';
const grid = I.parseDelimited(csv);
const t = I.gridToTable(grid);
const m = I.matchHeaders(t.headers, S.DATASETS.orders);
ok(m.confidence === 1 && m.map['Customer'] === 'region' && m.map['Item'] === 'product' && m.map['Qty'] === 'demand' && m.map['Confirmed'] === 'min', 'English headers matched: ' + JSON.stringify(m.map));
const conv = I.convertRows(D, S.DATASETS.orders, t.rows, m.map);
ok(conv.rows.length === 3 && conv.rows[0].region === 'aleppo' && conv.rows[0].product === 'tri' && conv.rows[0].demand === 1200 && conv.rows[0].min === 400, 'rows typed and names resolved: ' + JSON.stringify(conv.rows[0]));
ok(conv.created.length === 1 && conv.created[0].type === 'region' && S.byId(D.regions, conv.created[0].id), 'unknown region Palmyra was created: ' + conv.created[0].id);
const before = D.regions[0].d.tri.demand;
S.DATASETS.orders.apply(D, conv.rows);
ok(S.byId(D.regions, 'aleppo').d.tri.demand === 1200 && S.byId(D.regions, 'aleppo').d.s200.demand === 0 && D.regions[0].d.tri.demand === before, 'apply: Aleppo replaced (unlisted products zeroed), Damascus untouched');

// 2. An Arabic sheet pasted from Excel (tabs), Arabic digits, Arabic yes/no.
const D2 = S.sanitize(S.sampleData());
const tsv = 'المادة\tالمخزون\tوارد\tالسعر\tمستورد\nحليب بودرة\t١٬٣٥٠\t٥٠٠\t3.7\tنعم\nزيت زيتون\t420\t0\t4.6\tلا\n';
const g2 = I.parseDelimited(tsv);
ok(I.detectDelimiter(tsv) === '\t', 'tab delimiter detected');
const t2 = I.gridToTable(g2);
const m2 = I.matchHeaders(t2.headers, S.DATASETS.materials);
ok(m2.map['المادة'] === 'material' && m2.map['المخزون'] === 'stock' && m2.map['وارد'] === 'arriving' && m2.map['السعر'] === 'price' && m2.map['مستورد'] === 'imported', 'Arabic headers matched: ' + JSON.stringify(m2.map));
const c2 = I.convertRows(D2, S.DATASETS.materials, t2.rows, m2.map);
ok(c2.rows[0].material === 'milkpowder' && c2.rows[0].stock === 1350 && c2.rows[0].arriving === 500 && c2.rows[0].imported === true && c2.rows[1].imported === false, 'Arabic digits, names and yes/no read: ' + JSON.stringify(c2.rows[0]));

// 3. Template round trip in Arabic: extract -> template -> parse -> match -> convert -> same rows.
const D3 = S.sanitize(S.sampleData());
for (const id of Object.keys(S.DATASETS)) {
  const ds = S.DATASETS[id];
  const tpl = I.template(D3, ds, 'ar');
  const g = I.parseDelimited(tpl);
  const tt = ds.kind === 'single' ? I.singleFromGrid(g, ds) : (function () { const tb = I.gridToTable(g); return { map: I.matchHeaders(tb.headers, ds).map, rows: tb.rows }; })();
  const cc = I.convertRows(D3, ds, tt.rows, tt.map, { create: false });
  const orig = ds.extract(D3);
  let same = cc.rows.length === orig.length && cc.issues.length === 0;
  if (same) for (let i = 0; i < orig.length; i++) for (const k in orig[i]) { const a = orig[i][k], b = cc.rows[i][k]; if (Array.isArray(a) ? a.join() !== (b || []).join() : typeof a === 'number' ? Math.abs(a - b) > 1e-6 : a !== b) { same = false; break; } }
  ok(same, 'template round trip (ar): ' + id + ' (' + orig.length + ' rows' + (cc.issues.length ? ', issues ' + JSON.stringify(cc.issues.slice(0, 2)) : '') + ')');
}
// 4. A single handed in as name | value pairs.
const g4 = I.parseDelimited('النقد المتاح\t31000\nالحد الأدنى\t9000\nالعملة\tUSD');
const s4 = I.singleFromGrid(g4, S.DATASETS.money);
const c4 = I.convertRows(D3, S.DATASETS.money, s4.rows, s4.map);
ok(c4.rows[0].available === 31000 && c4.rows[0].buffer === 9000, 'name/value pairs for a single: ' + JSON.stringify(c4.rows[0]));
// 5. Quoted CSV with commas inside quotes and a BOM
const g5 = I.parseDelimited('﻿Region,Product,Price,Demand\n"Rural Damascus & Quneitra","Makdous 650 g (case of 12)",64,"1,000"\n');
ok(g5.length === 2 && g5[1][0] === 'Rural Damascus & Quneitra' && g5[1][3] === '1,000', 'quoted cells and BOM handled');
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
