// Sky Food engine checks. `node skyfood/test.js`
const E = require('./src/engine.js');
let fails = 0;
function ok(cond, msg) { if (!cond) { fails++; console.log('FAIL', msg); } else console.log('ok  ', msg); }
function near(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-6); }

// 1. Textbook LP: max 3x+2y, x+y<=4, x+3y<=6, x>=0,y>=0 -> x=4,y=0,z=12
let r = E.simplex([3, 2], [[1, 1], [1, 3]], [4, 6]);
ok(r.status === 'optimal' && near(r.z, 12) && near(r.x[0], 4), 'textbook LP ' + JSON.stringify([r.z, Array.from(r.x)]));
// 2. Negative RHS (>= constraint): max -x-y, x+y>=5  -> z=-5
r = E.simplex([-1, -1], [[-1, -1]], [-5]);
ok(r.status === 'optimal' && near(r.z, -5), 'phase 1 handles >= constraint, z=' + r.z);
// 3. Infeasible: x<=1, x>=2
r = E.simplex([1], [[1], [-1]], [1, -2]);
ok(r.status === 'infeasible', 'detects infeasible');
// 4. Unbounded
r = E.simplex([1], [[-1]], [0]);
ok(r.status === 'unbounded', 'detects unbounded');
// 5. Degenerate equality via two rows: x+y=3, max x -> 3
r = E.simplex([1, 0], [[1, 1], [-1, -1]], [3, -3]);
ok(r.status === 'optimal' && near(r.z, 3), 'equality by two rows');
// 6. Binary knapsack: max 10a+6b+4c, 5a+4b+3c<=10 (binary) -> a,b = 16
r = E.solveMILP([10, 6, 4], [[5, 4, 3], [1, 0, 0], [0, 1, 0], [0, 0, 1]], [10, 1, 1, 1], [0, 1, 2]);
ok(r.status === 'optimal' && near(r.z, 16), 'binary knapsack via branch and bound, z=' + r.z);

// 7. The company model: solve and verify every constraint with the raw matrix.
const d = E.sampleData();
const t0 = Date.now();
const base = E.solve(d, 'balanced');
const ms = Date.now() - t0;
ok(base.status === 'optimal', 'sample company solves (' + ms + ' ms)');
const m = base.model;
let worst = 0;
for (let i = 0; i < m.A.length; i++) { let lhs = 0; for (let j = 0; j < m.c.length; j++) lhs += m.A[i][j] * base.x[j]; worst = Math.max(worst, lhs - m.b[i]); }
ok(worst < 1e-6, 'plan satisfies every constraint (worst violation ' + worst.toExponential(2) + ')');
ok(base.x.every(v => v > -1e-9), 'no negative quantities');
ok(base.profit > 0, 'profit positive: ' + base.profit.toFixed(0));
ok(base.cashOut <= d.cash.available - d.cash.buffer + 1e-6, 'cash buffer respected: out ' + base.cashOut.toFixed(0) + ' of ' + (d.cash.available - d.cash.buffer));
ok(base.model.bins.every(j => near(base.x[j], Math.round(base.x[j]), 1e-6)), 'changeover flags are 0/1');
console.log('   plan:', base.products.map(p => p.id + '=' + Math.round(p.produce)).join(' '), '| runs', base.runs, '| service', (base.service * 100).toFixed(0) + '%', '| OT', base.otHours.toFixed(0), '| gen', base.genKwh.toFixed(0));
for (const L in base.lines) console.log('   line', L, base.lines[L].hours.toFixed(1) + '+' + base.lines[L].setup, '/', base.lines[L].cap);

// 8. Department plans: nobody beats the balanced plan on true profit.
const dp = E.departmentPlans(d);
for (const k of ['sales', 'production', 'finance']) {
  ok(dp[k].status === 'optimal' && dp[k].score <= dp.balanced.score + 1e-6, k + '-first profit ' + dp[k].profit.toFixed(0) + ' minus broken promises ' + dp[k].penalty.toFixed(0) + ' <= balanced ' + dp.balanced.score.toFixed(0));
}
ok(dp.sales.revenue >= dp.balanced.revenue - 1e-6, 'sales-first has the highest revenue');
ok(dp.production.runs <= dp.balanced.runs, 'production-first has no more changeovers');
ok(dp.finance.otHours < 1e-6 && dp.finance.genKwh < 1e-6, 'finance-first uses no overtime or generator');

// 9. Bottlenecks: at least one resource is binding, and relaxing never loses money.
const bn = E.bottlenecks(d, base);
ok(bn.length > 5 && bn.some(b => b.tight), 'some constraint binds: ' + bn.slice(0, 4).map(b => b.key + '=' + b.value.toFixed(2)).join(', '));
ok(bn.every(b => b.gain > -1e-3), 'relaxing a constraint never hurts');

// 10. Scenarios move the answer the right way.
const pc = E.solve(E.applyScenarios(d, ['powercut']), 'balanced');
ok(pc.profit <= base.profit + 1e-6 && pc.genKwh >= base.genKwh - 1e-6, 'power cut: profit ' + pc.profit.toFixed(0) + ', generator ' + pc.genKwh.toFixed(0) + ' kWh');
const bx = E.solve(E.applyScenarios(d, ['bigexport']), 'balanced');
ok(bx.exportUnits >= base.exportUnits - 1e-6, 'big export order ships more export');
const lp = E.solve(E.applyScenarios(d, ['latepayer']), 'balanced');
ok(lp.profit <= base.profit + 1e-6, 'late payer: profit ' + lp.profit.toFixed(0));
const all = E.solve(E.applyScenarios(d, Object.keys(E.SCENARIOS)), 'balanced');
ok(all.status === 'optimal', 'all scenarios at once still solves: profit ' + all.profit.toFixed(0));
// 11. Cash below the buffer must not crash.
const d3 = E.clone(d); d3.cash.available = 1000;
ok(E.solve(d3, 'balanced').status === 'optimal', 'cash below buffer still solves');

console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
