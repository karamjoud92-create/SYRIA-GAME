// Company model checks. `node skyfood/os/test-model.js`
const S = require('./src/schema.js');
const M = require('./src/model.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const near = (a, b, t) => Math.abs(a - b) <= (t || 1e-6);

const D = S.sanitize(S.sampleData());
let t0 = Date.now();
const rel = M.solve(D, 'balanced', { relaxed: true, keep: true });
console.log('   relaxed LP in ' + (Date.now() - t0) + ' ms, ' + rel.model.cols.length + ' columns x ' + rel.model.rows.length + ' rows, ' + rel.model.ints.length + ' integers');
ok(rel.status === 'optimal', 'relaxation solves');
t0 = Date.now();
const base = M.solve(D, 'balanced', { keep: true, budget: 90 });
const ms = Date.now() - t0;
ok(base.status === 'optimal', 'company plan solves in ' + ms + ' ms, ' + base.lps + ' LPs' + (base.proven ? ', proven optimal' : ', gap ' + (100 * (base.bound - base.objective) / Math.max(1, Math.abs(base.bound))).toFixed(2) + '%'));
const m = base.model;
let worst = 0;
for (let i = 0; i < m.A.length; i++) { let lhs = 0; for (let j = 0; j < m.c.length; j++) lhs += m.A[i][j] * base.x[j]; worst = Math.max(worst, lhs - m.b[i]); }
ok(worst < 1e-6, 'plan satisfies every constraint (worst violation ' + worst.toExponential(2) + ')');
ok(m.ints.every(j => near(base.x[j], Math.round(base.x[j]), 1e-6)), 'trips and runs are whole numbers');
ok(base.x.every(v => v > -1e-9), 'nothing negative');
ok(base.profit > 0 && base.cashEnd > D.cash.buffer - 1e-6, 'profit ' + base.profit.toFixed(0) + ', cash at week end ' + base.cashEnd.toFixed(0) + ' (floor ' + D.cash.buffer + ')');
// Stock balance per product
base.products.forEach(p => { const r = base.regions.reduce((s, o) => s + (o.cases[p.id] || 0), 0); if (Math.abs(p.open + p.made + p.bought - r - p.inv) > 1e-6) ok(false, 'stock balance ' + p.id); });
ok(true, 'stock balances: open + made + bought = shipped + end stock, every product');
// Cold goods only on reefers: per region, cold kg <= reefer capacity sent
let coldOk = true;
base.regions.forEach(o => { let coldKg = 0, reeferCap = 0; D.products.forEach(p => { if (p.cold) coldKg += (o.cases[p.id] || 0) * p.kg; }); for (const v in o.trips) if (D.trucks[v].cold) reeferCap += o.trips[v] * D.trucks[v].capKg; if (coldKg > reeferCap + 1e-6) coldOk = false; });
ok(coldOk, 'cheese never exceeds refrigerated capacity sent to a region');
console.log('   made:', base.products.filter(p => p.line).map(p => p.id + '=' + Math.round(p.units) + 'u').join(' '));
console.log('   ship:', base.regions.map(o => o.id + ':' + Object.keys(o.trips).map(v => Math.round(o.trips[v])).join('/') + ' ' + Math.round(o.casesTotal) + 'c ' + Math.round(o.fill * 100) + '%').join('  '));
console.log('   lines:', Object.keys(base.lines).map(L => L + ' ' + base.lines[L].hours.toFixed(0) + '+' + base.lines[L].setup + '/' + base.lines[L].cap).join('  '), '| trucks:', Object.keys(base.trucks).map(v => v + ' ' + base.trucks[v].hours.toFixed(0) + '/' + base.trucks[v].cap).join('  '));
console.log('   money: revenue', base.revenue.toFixed(0), 'materials', base.matCost.toFixed(0), 'buy-in', base.buyIn.toFixed(0), 'freight', base.freight.toFixed(0), 'OT', base.otHours.toFixed(0) + 'h', 'gen', base.genKwh.toFixed(0) + 'kWh', '| cash in', base.cashIn.toFixed(0), 'out', base.cashOut.toFixed(0), 'end', base.cashEnd.toFixed(0), '| credit', base.credit.toFixed(0), '| promises', (base.service * 100).toFixed(0) + '%', 'fill', (base.fill * 100).toFixed(0) + '%');

t0 = Date.now();
const bn = M.bottlenecks(D);
console.log('   bottlenecks in ' + (Date.now() - t0) + ' ms: ' + bn.slice(0, 5).map(b => b.kind + ':' + b.key + '=' + b.value.toFixed(2) + (b.confirmed ? '*' : '')).join(', '));
ok(bn.length > 10 && bn.some(b => b.tight), 'something binds');
ok(bn.every(b => b.gain > -1e-3), 'relaxing never hurts');

t0 = Date.now();
const dp = M.departmentPlans(D, 60, base);
console.log('   department plans in ' + (Date.now() - t0) + ' ms');
for (const k of ['sales', 'production', 'fleet', 'finance']) {
  ok(dp[k].status === 'optimal' && dp[k].score <= dp.balanced.score + 1e-6, k + '-first: profit ' + dp[k].profit.toFixed(0) + ' minus broken promises ' + dp[k].penalty.toFixed(0) + ' <= balanced ' + dp.balanced.score.toFixed(0));
}
ok(dp.finance.credit < 1e-6 && dp.finance.otHours < 1e-6, 'finance-first: no credit, no overtime');
ok(dp.fleet.km <= dp.balanced.km * 1.1 + 1e-6, 'fleet-first drives no more km than balanced, within the search tolerance (' + dp.fleet.km.toFixed(0) + ' vs ' + dp.balanced.km.toFixed(0) + ')');
console.log('   sales-first ships', dp.sales.casesShipped.toFixed(0), 'cases, revenue', dp.sales.revenue.toFixed(0), '| balanced', dp.balanced.casesShipped.toFixed(0), 'cases, revenue', dp.balanced.revenue.toFixed(0));

t0 = Date.now();
const cards = M.decisionDeck(D, base, bn);
console.log('   ' + cards.length + ' decision cards in ' + (Date.now() - t0) + ' ms: ' + cards.map(c => c.kind + '(' + c.options.map(o => o.id + (o.preview ? ' ' + o.preview.profit.toFixed(0) : '?')).join(',') + ')').join(' '));
ok(cards.length >= 2 && cards.every(c => c.options.every(o => o.preview)), 'cards have previews for every option');
ok(cards.every(c => near(c.options[0].preview.profit, 0)), 'first option of every card is "as planned"');

for (const k of Object.keys(M.SCENARIOS)) {
  const r = M.solve(M.applyScenarios(D, [k]), 'balanced', { relaxed: true });
  ok(r.status === 'optimal', 'scenario ' + k + ': profit ' + r.profit.toFixed(0) + ' (base ' + rel.profit.toFixed(0) + ')');
}
const all = M.solve(M.applyScenarios(D, Object.keys(M.SCENARIOS)), 'balanced', { budget: 30 });
ok(all.status === 'optimal', 'all scenarios at once still solves: ' + all.profit.toFixed(0));
const D3 = S.clone(D); D3.cash.available = 0; D3.regions.forEach(r => r.cashShare = 0);
ok(M.solve(D3, 'balanced', { relaxed: true }).status === 'optimal', 'no cash at all still solves');
const D4 = S.clone(D); D4.regions[6].closed = true;
ok(M.solve(D4, 'balanced', { relaxed: true }).regions.every(o => o.id !== 'aleppo'), 'a closed region is left out');
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
