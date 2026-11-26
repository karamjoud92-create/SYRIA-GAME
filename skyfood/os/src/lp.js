// Sky Control Room: the solver. Pure arithmetic, no DOM. Runs in the page, in a Web Worker and in Node.
//
//   simplex(c, A, b)        maximize c·x  s.t. A x <= b, x >= 0   (dense two-phase simplex, Dantzig then Bland)
//                           also returns the dual value of every row: what one more unit of its right side is worth.
//   solveMIP(c, A, b, ints) the same with some variables whole numbers, within a budget of LP solves:
//                           relaxation -> rounding and diving incumbents -> best-first branch and bound -> ±1 local search.
(function (root) {
  'use strict';
  var EPS = 1e-9;

  function simplex(c, A, b) {
    var m = A.length, n = c.length, i, j;
    var neg = new Uint8Array(m), k = 0;
    for (i = 0; i < m; i++) if (b[i] < -EPS) { neg[i] = 1; k++; }
    var W = n + m + k + 1;
    var T = new Array(m), basis = new Int32Array(m), ai = 0;
    for (i = 0; i < m; i++) {
      var row = new Float64Array(W), src = A[i], sgn = neg[i] ? -1 : 1;
      if (sgn === 1) { for (j = 0; j < n; j++) row[j] = src[j]; } else { for (j = 0; j < n; j++) row[j] = -src[j]; }
      row[n + i] = sgn;
      if (neg[i]) { row[n + m + ai] = 1; basis[i] = n + m + ai; ai++; } else basis[i] = n + i;
      row[W - 1] = sgn * b[i];
      T[i] = row;
    }
    var iters = 0;
    function pivot(r, col, zrow) {
      var pr = T[r], pv = pr[col], jj, ii, f, ro;
      for (jj = 0; jj < W; jj++) pr[jj] /= pv;
      for (ii = 0; ii < m; ii++) if (ii !== r) {
        ro = T[ii]; f = ro[col];
        if (f > EPS || f < -EPS) { for (jj = 0; jj < W; jj++) ro[jj] -= f * pr[jj]; }
      }
      f = zrow[col];
      if (f > EPS || f < -EPS) { for (jj = 0; jj < W; jj++) zrow[jj] -= f * pr[jj]; }
      basis[r] = col;
    }
    function run(zrow, maxCol) {
      for (var it = 0; it < 20000; it++) {
        iters++;
        var enter = -1, most = -EPS;
        if (it < 2000) { for (j = 0; j < maxCol; j++) if (zrow[j] < most) { most = zrow[j]; enter = j; } }
        else { for (j = 0; j < maxCol; j++) if (zrow[j] < -EPS) { enter = j; break; } }   // Bland: cannot cycle
        if (enter < 0) return 'optimal';
        var leave = -1, best = Infinity;
        for (i = 0; i < m; i++) {
          var a = T[i][enter];
          if (a > EPS) {
            var ratio = T[i][W - 1] / a;
            if (ratio < best - EPS || (ratio <= best + EPS && leave >= 0 && basis[i] < basis[leave])) { best = ratio; leave = i; }
          }
        }
        if (leave < 0) return 'unbounded';
        pivot(leave, enter, zrow);
      }
      return 'iterations';
    }
    if (k > 0) {
      var z1 = new Float64Array(W);
      for (j = n + m; j < W - 1; j++) z1[j] = 1;
      for (i = 0; i < m; i++) if (basis[i] >= n + m) { var ri = T[i]; for (j = 0; j < W; j++) z1[j] -= ri[j]; }
      var st1 = run(z1, W - 1);
      if (st1 !== 'optimal' || -z1[W - 1] > 1e-6) return { status: 'infeasible', iters: iters };
      for (i = 0; i < m; i++) if (basis[i] >= n + m) {
        var col = -1;
        for (j = 0; j < n + m; j++) if (Math.abs(T[i][j]) > 1e-7) { col = j; break; }
        if (col >= 0) pivot(i, col, z1);
      }
    }
    var z = new Float64Array(W);
    for (j = 0; j < n; j++) z[j] = -c[j];
    for (i = 0; i < m; i++) { var cb = basis[i] < n ? c[basis[i]] : 0; if (cb) { var rr = T[i]; for (j = 0; j < W; j++) z[j] += cb * rr[j]; } }
    var st = run(z, n + m);
    if (st !== 'optimal') return { status: st, iters: iters };
    var x = new Float64Array(n), duals = new Float64Array(m);
    for (i = 0; i < m; i++) if (basis[i] < n) x[basis[i]] = T[i][W - 1];
    for (i = 0; i < m; i++) duals[i] = Math.max(0, z[n + i]);     // value of one more unit of row i's right side
    return { status: 'optimal', x: x, z: z[W - 1], duals: duals, iters: iters };
  }

  // Solve with some columns fixed: those columns are removed and their contribution moved to the right side.
  function solveFixed(c, A, b, fix) {
    var n = c.length, keep = [], j, i;
    for (j = 0; j < n; j++) if (fix[j] === undefined) keep.push(j);
    var c2 = new Float64Array(keep.length), A2 = new Array(A.length), b2 = new Float64Array(A.length), zc = 0;
    for (j = 0; j < keep.length; j++) c2[j] = c[keep[j]];
    for (j in fix) zc += c[j] * fix[j];
    for (i = 0; i < A.length; i++) {
      var r = A[i], r2 = new Float64Array(keep.length), rhs = b[i];
      for (j = 0; j < keep.length; j++) r2[j] = r[keep[j]];
      for (j in fix) rhs -= r[j] * fix[j];
      A2[i] = r2; b2[i] = rhs;
    }
    var s = simplex(c2, A2, b2);
    if (s.status !== 'optimal') return s;
    var x = new Float64Array(n);
    for (j = 0; j < keep.length; j++) x[keep[j]] = s.x[j];
    for (j in fix) x[j] = fix[j];
    return { status: 'optimal', x: x, z: s.z + zc, duals: s.duals, iters: s.iters };
  }

  // opts: { budget: total LP solves allowed (default 120), bb: share for branch and bound, onProgress(fn) }
  function solveMIP(c, A, b, ints, opts) {
    opts = opts || {};
    var budget = opts.budget || 120, lps = 0, n = c.length, best = null, t;
    function note(stage) { if (opts.onProgress) opts.onProgress({ stage: stage, lps: lps, best: best ? best.z : null }); }
    function lp(A2, b2) { lps++; return simplex(c, A2, b2); }
    function fixedLP(fix) { lps++; return solveFixed(c, A, b, fix); }
    function frac(v) { return Math.abs(v - Math.round(v)); }
    function take(r) { if (r && r.status === 'optimal' && (!best || r.z > best.z + 1e-7)) { best = r; return true; } return false; }
    var root_ = lp(A, b);
    if (root_.status !== 'optimal') return { status: root_.status, lps: lps };
    var rootZ = root_.z;
    var allInt = true;
    for (t = 0; t < ints.length; t++) if (frac(root_.x[ints[t]]) > 1e-6) { allInt = false; break; }
    if (allInt) return { status: 'optimal', x: root_.x, z: root_.z, duals: root_.duals, bound: root_.z, proven: true, lps: lps, relaxation: root_ };

    // Incumbents from rounding the relaxation.
    function rounded(roundFn) { var fix = {}; for (t = 0; t < ints.length; t++) fix[ints[t]] = roundFn(root_.x[ints[t]]); take(fixedLP(fix)); }
    rounded(function (v) { return Math.floor(v + 1e-9); });
    rounded(function (v) { return v - Math.floor(v) > 0.3 ? Math.ceil(v - 1e-9) : Math.floor(v + 1e-9); });
    rounded(function (v) { return v - Math.floor(v) > 0.05 ? Math.ceil(v - 1e-9) : Math.floor(v + 1e-9); });
    note('rounding');
    // Dive: fix the most nearly whole integer, re-solve, repeat. Always runs to the end: it is the best start,
    // and it costs at most one LP per integer that was fractional.
    (function () {
      var fix = {}, r = root_, left = ints.slice();
      while (left.length && r.status === 'optimal') {
        var pick = -1, least = Infinity, pi = -1;
        for (t = 0; t < left.length; t++) { var d = frac(r.x[left[t]]); if (d < least) { least = d; pick = left[t]; pi = t; } }
        fix[pick] = Math.round(r.x[pick]); left.splice(pi, 1);
        if (least < 1e-6) continue;                            // already whole: costs nothing
        r = fixedLP(fix);
      }
      if (r.status === 'optimal') { var ok = true; for (t = 0; t < ints.length; t++) if (frac(r.x[ints[t]]) > 1e-6) { ok = false; break; } if (ok) take(r); }
    })();
    note('dive');
    // Best-first branch and bound within its share of the budget.
    var bbBudget = Math.max(0, Math.floor((budget - lps) * (opts.bb === undefined ? 0.4 : opts.bb))), bbStart = lps;
    budget = Math.max(budget, lps);
    var open = [{ A: A, b: b, r: root_ }], proven = false;
    while (open.length) {
      open.sort(function (p, q) { return p.r.z - q.r.z; });
      var node = open.pop();
      if (best && node.r.z <= best.z + 1e-7) { proven = true; open = []; break; }
      var pick2 = -1, most = 1e-6;
      for (t = 0; t < ints.length; t++) { var dd = frac(node.r.x[ints[t]]); if (dd > most) { most = dd; pick2 = ints[t]; } }
      if (pick2 < 0) { take(node.r); continue; }
      if (lps - bbStart >= bbBudget) break;
      var v0 = node.r.x[pick2], dn = new Float64Array(n), up = new Float64Array(n); dn[pick2] = 1; up[pick2] = -1;
      var cA = node.A.concat([dn]), cb = node.b.concat([Math.floor(v0)]), rd = lp(cA, cb);
      if (rd.status === 'optimal' && (!best || rd.z > best.z + 1e-7)) open.push({ A: cA, b: cb, r: rd });
      var uA = node.A.concat([up]), ub = node.b.concat([-Math.ceil(v0)]), ru = lp(uA, ub);
      if (ru.status === 'optimal' && (!best || ru.z > best.z + 1e-7)) open.push({ A: uA, b: ub, r: ru });
    }
    if (!open.length && best) proven = true;
    var bound = open.length ? open[open.length - 1].r.z : (best ? best.z : rootZ);
    note('branch');
    if (!best) return { status: 'infeasible', lps: lps };
    // Local search: nudge each integer that is in play by one, keep improvements.
    if (!proven) {
      var inPlay = ints.filter(function (j) { return best.x[j] > 0.5 || frac(root_.x[j]) > 1e-6; });
      var improved = true, rounds = 0;
      while (improved && rounds++ < 3 && lps < budget) {
        improved = false;
        for (t = 0; t < inPlay.length && lps < budget; t++) {
          var j = inPlay[t], cur = Math.round(best.x[j]);
          for (var dlt = -1; dlt <= 1; dlt += 2) {
            var val = cur + dlt; if (val < 0 || lps >= budget) continue;
            var fix2 = {}; for (var u = 0; u < ints.length; u++) fix2[ints[u]] = Math.round(best.x[ints[u]]); fix2[j] = val;
            if (take(fixedLP(fix2))) improved = true;
          }
        }
      }
      note('polish');
    }
    return { status: 'optimal', x: best.x, z: best.z, duals: best.duals, bound: Math.max(bound, best.z), proven: proven, lps: lps, relaxation: root_ };
  }

  var api = { simplex: simplex, solveFixed: solveFixed, solveMIP: solveMIP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LP = api;
})(typeof self !== 'undefined' ? self : (typeof window !== 'undefined' ? window : globalThis));
