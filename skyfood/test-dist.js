// Distribution engine checks. `node skyfood/test-dist.js`
const E = require('./src/dist-engine.js');
const SE = require('./src/engine.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const near = (a, b, t) => Math.abs(a - b) <= (t || 1e-6);

// General-integer knapsack: max 5x+4y, 6x+4y<=24, x+2y<=6, x,y int -> x=3,y=1 (19)? check: x=4,y=0 -> 20, 24<=24 ok, 4<=6 ok -> 20
let r = E.solveMIP([5, 4], [[6, 4], [1, 2]], [24, 6], [0, 1]);
ok(r.status === 'optimal' && near(r.z, 20), 'integer LP via branch and bound, z=' + r.z + ' x=' + Array.from(r.x).map(v => +v.toFixed(3)));
// Down-branch must matter: max x, x<=2.5 int -> 2
r = E.solveMIP([1], [[1]], [2.5], [0]);
ok(near(r.z, 2), 'rounds down when it must, z=' + r.z);

const d = E.sampleData();
let t0 = Date.now();
const base = E.solve(d, 'balanced');
const ms = Date.now() - t0;
ok(base.status === 'optimal', 'sample distribution solves (' + ms + ' ms, ' + E.solveMIP.nodes + ' nodes)');
const m = base.model;
let worst = 0;
for (let i = 0; i < m.A.length; i++) { let lhs = 0; for (let j = 0; j < m.c.length; j++) lhs += m.A[i][j] * base.x[j]; worst = Math.max(worst, lhs - m.b[i]); }
ok(worst < 1e-6, 'plan satisfies every constraint (worst violation ' + worst.toExponential(2) + ')');
ok(m.ints.every(j => near(base.x[j], Math.round(base.x[j]), 1e-6)), 'trips are whole numbers');
ok(base.profit > 0, 'contribution positive: ' + base.profit.toFixed(0));
ok(base.bound >= base.objective - 1e-6, 'found ' + base.objective.toFixed(0) + ', bound ' + base.bound.toFixed(0) + (base.proven ? ' (proven optimal)' : ' (gap ' + (100 * (base.bound - base.objective) / Math.max(1, Math.abs(base.bound))).toFixed(1) + '%)'));
const coldOnDry = d.products.filter(p => p.cold).some(p => d.routes.some(rt => Object.keys(m.ix.cases[p.id][rt.id]).some(v => !d.trucks[v].cold)));
ok(!coldOnDry, 'cheese never rides a dry truck');
console.log('   routes:', base.routes.map(o => o.id + ':' + Object.keys(o.trips).map(v => Math.round(o.trips[v])).join('/') + ' ' + Math.round(o.casesTotal) + 'c ' + Math.round(o.fill * 100) + '%').join('  '));
console.log('   trucks:', Object.keys(base.trucks).map(v => v + ' ' + base.trucks[v].hours.toFixed(0) + '/' + base.trucks[v].cap + 'h').join('  '), '| service', (base.service * 100).toFixed(0) + '%', '| cash in', base.cashIn.toFixed(0), 'freight', base.freight.toFixed(0), 'credit', base.credit.toFixed(0));

t0 = Date.now();
const dp = E.departmentPlans(d);
console.log('   department plans in ' + (Date.now() - t0) + ' ms');
for (const k of ['sales', 'fleet', 'finance']) {
  ok(dp[k].status === 'optimal' && dp[k].score <= dp.balanced.score + 1e-6, k + '-first: profit ' + dp[k].profit.toFixed(0) + ' minus broken promises ' + dp[k].penalty.toFixed(0) + ' <= balanced ' + dp.balanced.score.toFixed(0));
}
ok(dp.fleet.km <= dp.balanced.km + 1e-6, 'fleet-first drives fewer km: ' + dp.fleet.km.toFixed(0) + ' vs ' + dp.balanced.km.toFixed(0));
ok(dp.finance.credit < 1e-6, 'finance-first extends no credit');

t0 = Date.now();
const bn = E.bottlenecks(d);
console.log('   bottlenecks in ' + (Date.now() - t0) + ' ms');
ok(bn.length > 5 && bn.some(b => b.tight), 'something binds: ' + bn.slice(0, 4).map(b => b.key + '=' + b.value.toFixed(2)).join(', '));
ok(bn.every(b => b.gain > -1e-3), 'relaxing never hurts');

const f = E.solve(E.applyScenarios(d, ['fuel30']));
ok(f.score <= base.score + 1e-6, 'fuel +30%: score ' + base.score.toFixed(0) + ' -> ' + f.score.toFixed(0));
const rd = E.solve(E.applyScenarios(d, ['reeferdown']));
ok(rd.score <= base.score + 1e-6, 'one reefer down: ' + rd.score.toFixed(0));
const all = E.solve(E.applyScenarios(d, Object.keys(E.SCENARIOS)));
ok(all.status === 'optimal', 'all scenarios at once still solves: ' + all.score.toFixed(0));
const d3 = E.clone(d); d3.cash.available = 0; d3.routes.forEach(r => r.cashShare = 0);
ok(E.solve(d3).status === 'optimal', 'no cash and nobody pays on delivery still solves (ships nothing)');
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
