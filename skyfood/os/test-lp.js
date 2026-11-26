// Solver checks: known answers, duals, fixed solves, integers, and speed at the size the company model reaches.
const LP = require('./src/lp.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const near = (a, b, t) => Math.abs(a - b) <= (t || 1e-6);

let r = LP.simplex([3, 2], [[1, 1], [1, 3]], [4, 6]);
ok(r.status === 'optimal' && near(r.z, 12) && near(r.x[0], 4), 'textbook LP z=' + r.z);
ok(near(r.duals[0], 3) && near(r.duals[1], 0), 'duals: first row worth 3, second slack (' + Array.from(r.duals).map(v => +v.toFixed(3)) + ')');
r = LP.simplex([-1, -1], [[-1, -1]], [-5]);
ok(r.status === 'optimal' && near(r.z, -5), 'phase 1 handles >= rows');
ok(near(r.duals[0], 1), 'dual of a negated row is still the right value: ' + r.duals[0]);
r = LP.simplex([1], [[1], [-1]], [1, -2]);
ok(r.status === 'infeasible', 'infeasible detected');
r = LP.simplex([1], [[-1]], [0]);
ok(r.status === 'unbounded', 'unbounded detected');
r = LP.solveFixed([3, 2], [[1, 1], [1, 3]], [4, 6], { 0: 2 });
ok(r.status === 'optimal' && near(r.x[0], 2) && near(r.x[1], 4 / 3) && near(r.z, 6 + 8 / 3), 'fixed solve removes the column and keeps the objective: z=' + r.z.toFixed(3));
r = LP.solveMIP([5, 4], [[6, 4], [1, 2]], [24, 6], [0, 1]);
ok(r.status === 'optimal' && near(r.z, 20) && r.proven, 'integer LP: z=' + r.z + ' proven=' + r.proven);
r = LP.solveMIP([10, 6, 4], [[5, 4, 3], [1, 0, 0], [0, 1, 0], [0, 0, 1]], [10, 1, 1, 1], [0, 1, 2]);
ok(near(r.z, 16), 'binary knapsack z=' + r.z);

// Random feasible LPs: the dual of a tight row predicts the gain from loosening it a little.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let predicted = 0, checked = 0;
for (let trial = 0; trial < 20; trial++) {
  const n = 12, m = 8, c = [], A = [], b = [];
  for (let j = 0; j < n; j++) c.push(rnd() * 10);
  for (let i = 0; i < m; i++) { const row = []; for (let j = 0; j < n; j++) row.push(rnd() < 0.6 ? rnd() * 5 : 0); A.push(row); b.push(5 + rnd() * 50); }
  const s = LP.simplex(c, A, b);
  if (s.status !== 'optimal') continue;
  for (let i = 0; i < m; i++) {
    const b2 = b.slice(); b2[i] += 1e-3;
    const s2 = LP.simplex(c, A, b2);
    checked++;
    if (near(s2.z - s.z, s.duals[i] * 1e-3, 1e-5)) predicted++;
  }
}
ok(predicted >= checked * 0.95, 'duals predict the gain from +0.001 on a row: ' + predicted + '/' + checked);

// Speed at the company model's size: ~210 columns, ~210 rows, 30 integers.
{
  const n = 210, m = 210, c = [], A = [], b = [];
  for (let j = 0; j < n; j++) c.push(rnd() * 10 - 2);
  for (let i = 0; i < m; i++) { const row = new Array(n).fill(0); for (let k = 0; k < 6; k++) row[Math.floor(rnd() * n)] = rnd() * 5; A.push(row); b.push(10 + rnd() * 100); }
  for (let j = 0; j < n; j++) { const row = new Array(n).fill(0); row[j] = 1; if (A.length < m + 0) { } }   // keep m rows
  let t0 = Date.now(); const s = LP.simplex(c, A, b); const lpMs = Date.now() - t0;
  ok(s.status === 'optimal' || s.status === 'unbounded', 'big LP solves in ' + lpMs + ' ms (' + s.iters + ' pivots), status ' + s.status);
  const ints = []; for (let j = 0; j < 30; j++) ints.push(j * 7);
  // make it bounded: add x_j <= 8 rows for the integers
  const A2 = A.slice(), b2 = b.slice();
  ints.forEach(j => { const row = new Array(n).fill(0); row[j] = 1; A2.push(row); b2.push(8); });
  t0 = Date.now(); const mip = LP.solveMIP(c, A2, b2, ints, { budget: 60 }); const mipMs = Date.now() - t0;
  ok(mip.status === 'optimal' && ints.every(j => near(mip.x[j], Math.round(mip.x[j]), 1e-6)), 'big MIP in ' + mipMs + ' ms, ' + mip.lps + ' LPs, gap ' + ((mip.bound - mip.z) / Math.max(1, Math.abs(mip.bound)) * 100).toFixed(2) + '%');
}
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
