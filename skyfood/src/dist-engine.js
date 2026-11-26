// Sky Joud distribution engine. Pure logic, no DOM. Needs SkyEngine (engine.js) for the simplex.
//
// The GM's distribution problem for one week: which trucks go to which region with what, who gets
// product when there is not enough, whom to sell on credit, and whether the cash customers pay for
// the fuel that reaches the credit customers. Trips are whole numbers; everything else is continuous.
(function (root) {
  'use strict';
  var SE = root.SkyEngine || (typeof require === 'function' ? require('./engine.js') : null);
  var simplex = SE.simplex, clone = SE.clone;

  // General-integer branch and bound on top of the simplex. Depth-first, down-branch first (fewer
  // trips is always feasible), incumbent from rounding the relaxation down, node cap so the page
  // never hangs; at the cap the best plan found so far is returned.
  function solveMIP(c, A, b, ints, cap, quick) {
    cap = cap || (quick ? 60 : 200);
    var n = c.length, lps = 0, best = null;
    function lp(A2, b2) { lps++; return simplex(c, A2, b2); }
    var root_ = lp(A, b);
    if (root_.status !== 'optimal') return root_;
    function pickFrac(r) { var pick = -1, most = 1e-6; for (var t = 0; t < ints.length; t++) { var v = r.x[ints[t]], d = Math.abs(v - Math.round(v)); if (d > most) { most = d; pick = ints[t]; } } return pick; }
    function fixed(roundFn) {                 // incumbent: every integer fixed at a rounding of the relaxation
      var A0 = A.slice(), b0 = b.slice();
      ints.forEach(function (j) { var f = roundFn(root_.x[j]); var r1 = new Float64Array(n); r1[j] = 1; A0.push(r1); b0.push(f); var r2 = new Float64Array(n); r2[j] = -1; A0.push(r2); b0.push(-f); });
      var r = lp(A0, b0); if (r.status === 'optimal' && (!best || r.z > best.z)) best = r;
    }
    fixed(function (v) { return Math.floor(v + 1e-9); });
    fixed(function (v) { return v - Math.floor(v) > 0.3 ? Math.ceil(v - 1e-9) : Math.floor(v + 1e-9); });
    fixed(function (v) { return Math.ceil(v - 1e-9); });
    // Dive: fix the most nearly whole trip count, re-solve, repeat. Usually the best start.
    (function () {
      var A0 = A.slice(), b0 = b.slice(), r = root_, done = {};
      for (var step = 0; step < ints.length && r.status === 'optimal'; step++) {
        var pick = -1, least = Infinity;
        for (var t = 0; t < ints.length; t++) { var j = ints[t]; if (done[j]) continue; var v = r.x[j], dd = Math.abs(v - Math.round(v)); if (dd < least) { least = dd; pick = j; } }
        if (pick < 0) break;
        var f = Math.round(r.x[pick]); done[pick] = true;
        var r1 = new Float64Array(n); r1[pick] = 1; A0.push(r1); b0.push(f); var r2 = new Float64Array(n); r2[pick] = -1; A0.push(r2); b0.push(-f);
        if (least < 1e-6) continue;           // already whole: fixing it costs nothing, no LP needed
        r = lp(A0, b0);
      }
      if (r.status === 'optimal' && pickFrac(r) < 0 && (!best || r.z > best.z)) best = r;
    })();
    // Best-first: always expand the open node with the highest bound.
    var open = [{ A: A, b: b, r: root_ }], proven = false;
    while (open.length) {
      open.sort(function (p, q) { return p.r.z - q.r.z; });
      var node = open.pop();
      if (best && node.r.z <= best.z + 1e-7) { proven = true; break; }     // nothing left can beat the incumbent
      var pick = pickFrac(node.r);
      if (pick < 0) { best = node.r; continue; }
      if (lps >= cap) break;
      var v0 = node.r.x[pick], dn = new Float64Array(n), up = new Float64Array(n); dn[pick] = 1; up[pick] = -1;
      var cA = node.A.concat([dn]), cb = node.b.concat([Math.floor(v0)]), rd = lp(cA, cb);
      if (rd.status === 'optimal' && (!best || rd.z > best.z + 1e-7)) open.push({ A: cA, b: cb, r: rd });
      var uA = node.A.concat([up]), ub = node.b.concat([-Math.ceil(v0)]), ru = lp(uA, ub);
      if (ru.status === 'optimal' && (!best || ru.z > best.z + 1e-7)) open.push({ A: uA, b: ub, r: ru });
    }
    if (!open.length) proven = true;
    var bound = open.length ? open[open.length - 1].r.z : (best ? best.z : root_.z);
    if (!best) { solveMIP.nodes = lps; return { status: 'infeasible' }; }
    // Local search when not proven: nudge each trip count by one, keep improvements, repeat.
    if (!proven) {
      var improved = true, rounds = 0;
      while (improved && rounds++ < (quick ? 1 : 3)) {
        improved = false;
        for (var t = 0; t < ints.length; t++) {
          var j = ints[t], cur = Math.round(best.x[j]);
          for (var dlt = -1; dlt <= 1; dlt += 2) {
            var val = cur + dlt; if (val < 0) continue;
            var A1 = A.slice(), b1 = b.slice();
            ints.forEach(function (jj) { var f = jj === j ? val : Math.round(best.x[jj]); var q1 = new Float64Array(n); q1[jj] = 1; A1.push(q1); b1.push(f); var q2 = new Float64Array(n); q2[jj] = -1; A1.push(q2); b1.push(-f); });
            var rr = lp(A1, b1);
            if (rr.status === 'optimal' && rr.z > best.z + 1e-6) { best = rr; improved = true; }
          }
        }
      }
    }
    solveMIP.nodes = lps;
    best.proven = proven; best.bound = Math.max(bound, best.z);
    return best;
  }

  // ---------------------------------------------------------------------------------------
  // Sample data. EXAMPLE FIGURES: a Damascus depot serving eight regions. Every number is to be
  // replaced by the real one. Governorate ids match the map.
  // ---------------------------------------------------------------------------------------
  function sampleData() {
    function ch(price, demand, min) { return { price: price, demand: demand, min: min || 0 }; }
    return {
      v: 1, currency: 'USD', week: '',
      products: [
        { id: 'tri', name: { en: 'Triangle cheese (case of 24)', ar: 'جبنة مثلثات (كرتونة 24)' }, cold: true, kg: 8, cost: 22, avail: 1100 },
        { id: 'spread', name: { en: 'Spreadable cheese (case of 12)', ar: 'جبنة قابلة للدهن (كرتونة 12)' }, cold: true, kg: 3.5, cost: 12, avail: 900 },
        { id: 'makdous', name: { en: 'Makdous (case of 12)', ar: 'مكدوس (كرتونة 12)' }, cold: false, kg: 11, cost: 50, avail: 450 },
        { id: 'pickles', name: { en: 'Pickles (case of 12)', ar: 'مخلل (كرتونة 12)' }, cold: false, kg: 10, cost: 18, avail: 700 },
        { id: 'jam', name: { en: 'Jam (case of 12)', ar: 'مربى (كرتونة 12)' }, cold: false, kg: 7, cost: 24, avail: 500 },
        { id: 'partner', name: { en: 'Partner brand pasta (case of 20)', ar: 'معكرونة شريك (كرتونة 20)' }, cold: false, kg: 10, cost: 9.5, avail: 1500 }
      ],
      routes: [
        { id: 'dam', name: { en: 'Damascus city', ar: 'مدينة دمشق' }, govs: ['damascus'], hours: 2, km: 40, fees: 0, cashShare: 0.6, creditLimit: 24000,
          d: { tri: ch(30, 420, 200), spread: ch(17, 350, 150), makdous: ch(66, 120, 50), pickles: ch(26, 220, 80), jam: ch(33, 160, 60), partner: ch(11, 500, 200) } },
        { id: 'rif', name: { en: 'Rural Damascus & Quneitra', ar: 'ريف دمشق والقنيطرة' }, govs: ['rif', 'quneitra'], hours: 4, km: 130, fees: 10, cashShare: 0.5, creditLimit: 12000,
          d: { tri: ch(29, 260, 100), spread: ch(16.5, 200, 80), makdous: ch(64, 70, 20), pickles: ch(25, 160, 50), jam: ch(32, 110, 30), partner: ch(10.8, 350, 100) } },
        { id: 'south', name: { en: 'Daraa & Suwayda', ar: 'درعا والسويداء' }, govs: ['daraa', 'suwayda'], hours: 6, km: 250, fees: 25, cashShare: 0.4, creditLimit: 11000,
          d: { tri: ch(30, 150, 60), spread: ch(17, 120, 40), makdous: ch(66, 40, 0), pickles: ch(26, 110, 30), jam: ch(33, 70, 0), partner: ch(11, 250, 50) } },
        { id: 'homs', name: { en: 'Homs', ar: 'حمص' }, govs: ['homs'], hours: 5, km: 330, fees: 30, cashShare: 0.4, creditLimit: 11000,
          d: { tri: ch(31, 220, 100), spread: ch(17.5, 180, 60), makdous: ch(68, 60, 20), pickles: ch(27, 150, 40), jam: ch(34, 100, 30), partner: ch(11.2, 300, 80) } },
        { id: 'hama', name: { en: 'Hama & Idlib', ar: 'حماة وإدلب' }, govs: ['hama', 'idlib'], hours: 7, km: 450, fees: 40, cashShare: 0.35, creditLimit: 8000,
          d: { tri: ch(31, 180, 60), spread: ch(17.5, 150, 40), makdous: ch(68, 50, 0), pickles: ch(27, 130, 30), jam: ch(34, 80, 0), partner: ch(11.2, 280, 50) } },
        { id: 'coast', name: { en: 'Latakia & Tartus', ar: 'اللاذقية وطرطوس' }, govs: ['latakia', 'tartus'], hours: 9, km: 600, fees: 50, cashShare: 0.5, creditLimit: 11000,
          d: { tri: ch(32, 260, 100), spread: ch(18, 220, 80), makdous: ch(70, 80, 30), pickles: ch(28, 160, 40), jam: ch(35, 120, 40), partner: ch(11.5, 300, 60) } },
        { id: 'aleppo', name: { en: 'Aleppo', ar: 'حلب' }, govs: ['aleppo'], hours: 11, km: 720, fees: 60, cashShare: 0.3, creditLimit: 18000,
          d: { tri: ch(33, 400, 150), spread: ch(18.5, 320, 100), makdous: ch(72, 100, 30), pickles: ch(28, 220, 60), jam: ch(35, 160, 40), partner: ch(11.5, 500, 100) } },
        { id: 'east', name: { en: 'Raqqa, Deir ez-Zor & Hasakeh', ar: 'الرقة ودير الزور والحسكة' }, govs: ['raqqa', 'deir', 'hasakeh'], hours: 16, km: 1100, fees: 120, cashShare: 0.7, creditLimit: 2500,
          d: { tri: ch(36, 200, 0), spread: ch(20, 150, 0), makdous: ch(78, 40, 0), pickles: ch(31, 120, 0), jam: ch(38, 80, 0), partner: ch(12.5, 300, 0) } }
      ],
      trucks: {
        reefer: { name: { en: 'Refrigerated 3 t', ar: 'مبرّدة 3 طن' }, cold: true, count: 2, capKg: 2800, hoursEach: 50, fuelLkm: 0.14, wearKm: 0.05 },
        dry5: { name: { en: 'Dry 5 t', ar: 'جافة 5 طن' }, cold: false, count: 2, capKg: 4800, hoursEach: 55, fuelLkm: 0.18, wearKm: 0.06 },
        dry10: { name: { en: 'Dry 10 t', ar: 'جافة 10 طن' }, cold: false, count: 1, capKg: 9500, hoursEach: 55, fuelLkm: 0.30, wearKm: 0.08 }
      },
      ops: { fuelPrice: 1.1, driverHour: 1.5, loadingHours: 1 },
      cash: { available: 3000 }
    };
  }

  function tripCost(d, r, v) {
    var T = d.trucks[v];
    return r.km * (T.fuelLkm * d.ops.fuelPrice + T.wearKm) + (r.fees || 0) + (r.hours + d.ops.loadingHours) * d.ops.driverHour;
  }

  // mode: 'balanced' | 'sales' | 'fleet' | 'finance'
  function buildModel(d, mode) {
    mode = mode || 'balanced';
    var cols = [], c = [], rows = [], A = [], b = [], ints = [];
    function col(name, obj) { cols.push(name); c.push(obj || 0); return cols.length - 1; }
    function row(name, coef, rhs) { rows.push(name); A.push(coef); b.push(rhs); }
    var P = d.products, R = d.routes, V = Object.keys(d.trucks);
    var ix = { cases: {}, trips: {}, short: {} };
    var p, r, v, i, j, k;
    for (i = 0; i < P.length; i++) {
      p = P[i]; ix.cases[p.id] = {}; ix.short[p.id] = {};
      for (j = 0; j < R.length; j++) {
        r = R[j]; var cc = r.d[p.id] || { price: 0, demand: 0, min: 0 };
        // Finance-first sells only to the customers who pay on delivery; promises to the rest break.
        if (mode === 'finance') cc = { price: cc.price, demand: cc.demand * r.cashShare, min: cc.min };
        var min = mode === 'sales' ? cc.demand : (cc.min || 0);
        var margin = mode === 'fleet' ? 0 : (cc.price - p.cost);
        ix.cases[p.id][r.id] = {};
        for (k = 0; k < V.length; k++) {
          v = V[k];
          if (p.cold && !d.trucks[v].cold) continue;                       // cheese rides cold only
          ix.cases[p.id][r.id][v] = col('c:' + p.id + ':' + r.id + ':' + v, margin);
        }
        ix.short[p.id][r.id] = col('short:' + p.id + ':' + r.id, -0.5 * cc.price);
        ix.short[p.id][r.id + ':min'] = min;
      }
    }
    for (j = 0; j < R.length; j++) {
      r = R[j]; ix.trips[r.id] = {};
      for (k = 0; k < V.length; k++) { v = V[k]; ix.trips[r.id][v] = col('t:' + r.id + ':' + v, -tripCost(d, r, v)); ints.push(ix.trips[r.id][v]); }
    }
    var N = cols.length;
    function z() { return new Float64Array(N); }
    // Stock per product.
    for (i = 0; i < P.length; i++) {
      p = P[i]; var rs = z();
      for (j = 0; j < R.length; j++) for (v in ix.cases[p.id][R[j].id]) rs[ix.cases[p.id][R[j].id][v]] = 1;
      row('stock:' + p.id, rs, p.avail);
    }
    // Demand ceilings and soft commitments.
    for (i = 0; i < P.length; i++) for (j = 0; j < R.length; j++) {
      p = P[i]; r = R[j]; var cc2 = r.d[p.id] || { demand: 0, min: 0 };
      var rd = z(), rm = z();
      for (v in ix.cases[p.id][r.id]) { rd[ix.cases[p.id][r.id][v]] = 1; rm[ix.cases[p.id][r.id][v]] = -1; }
      rm[ix.short[p.id][r.id]] = -1;
      row('demand:' + p.id + ':' + r.id, rd, mode === 'finance' ? cc2.demand * r.cashShare : cc2.demand);
      row('commit:' + p.id + ':' + r.id, rm, -ix.short[p.id][r.id + ':min']);
    }
    // Load per route and truck type: kg on board <= capacity x trips.
    for (j = 0; j < R.length; j++) for (k = 0; k < V.length; k++) {
      r = R[j]; v = V[k]; var rl = z();
      for (i = 0; i < P.length; i++) if (ix.cases[P[i].id][r.id][v] !== undefined) rl[ix.cases[P[i].id][r.id][v]] = P[i].kg;
      rl[ix.trips[r.id][v]] = -d.trucks[v].capKg;
      row('load:' + r.id + ':' + v, rl, 0);
    }
    // Hours per truck type.
    for (k = 0; k < V.length; k++) {
      v = V[k]; var rh = z();
      for (j = 0; j < R.length; j++) rh[ix.trips[R[j].id][v]] = R[j].hours + d.ops.loadingHours;
      row('hours:' + v, rh, d.trucks[v].count * d.trucks[v].hoursEach);
    }
    // Credit per route: the part not paid on delivery must fit the limit. Finance-first allows none.
    for (j = 0; j < R.length; j++) {
      r = R[j]; var rc = z();
      var share = mode === 'finance' ? 1 : r.cashShare;
      for (i = 0; i < P.length; i++) for (v in ix.cases[P[i].id][r.id]) rc[ix.cases[P[i].id][r.id][v]] = (1 - share) * (r.d[P[i].id] || { price: 0 }).price;
      row('credit:' + r.id, rc, r.creditLimit);
    }
    // Cash: fuel, fees and drivers this week are paid from cash in hand plus what is collected on delivery.
    var rk = z();
    for (j = 0; j < R.length; j++) {
      r = R[j];
      for (k = 0; k < V.length; k++) rk[ix.trips[r.id][V[k]]] = tripCost(d, r, V[k]);
      for (i = 0; i < P.length; i++) for (v in ix.cases[P[i].id][r.id]) rk[ix.cases[P[i].id][r.id][v]] = -(mode === 'finance' ? 1 : r.cashShare) * (r.d[P[i].id] || { price: 0 }).price;
    }
    row('cash', rk, Math.max(0, d.cash.available));
    return { c: c, A: A, b: b, cols: cols, rows: rows, ints: ints, ix: ix, mode: mode };
  }

  function evaluate(d, model, x) {
    var P = d.products, R = d.routes, V = Object.keys(d.trucks), ix = model.ix;
    var out = { routes: [], products: [], trucks: {}, revenue: 0, cogs: 0, freight: 0, cashIn: 0, credit: 0, trips: 0, km: 0, cases: 0, kg: 0,
      shortUnits: 0, commitUnits: 0, penalty: 0, demandCases: 0 };
    var i, j, k, v, p, r;
    for (k = 0; k < V.length; k++) out.trucks[V[k]] = { trips: 0, hours: 0, cap: d.trucks[V[k]].count * d.trucks[V[k]].hoursEach, kg: 0, kgCap: 0 };
    for (i = 0; i < P.length; i++) out.products.push({ id: P[i].id, shipped: 0, avail: P[i].avail, demand: 0, short: 0, cuts: [] });
    for (j = 0; j < R.length; j++) {
      r = R[j];
      var o = { id: r.id, trips: {}, tripsTotal: 0, cases: {}, casesTotal: 0, kg: 0, kgCap: 0, revenue: 0, cogs: 0, freight: 0, cashIn: 0, credit: 0, demand: 0, short: 0, commit: 0 };
      for (k = 0; k < V.length; k++) {
        v = V[k]; var tr = x[ix.trips[r.id][v]];
        o.trips[v] = tr; o.tripsTotal += tr; o.freight += tr * tripCost(d, r, v); o.kgCap += tr * d.trucks[v].capKg;
        out.trucks[v].trips += tr; out.trucks[v].hours += tr * (r.hours + d.ops.loadingHours); out.trucks[v].kgCap += tr * d.trucks[v].capKg;
        out.km += tr * r.km;
      }
      for (i = 0; i < P.length; i++) {
        p = P[i]; var cc = r.d[p.id] || { price: 0, demand: 0, min: 0 }, q = 0;
        for (v in ix.cases[p.id][r.id]) { var qv = x[ix.cases[p.id][r.id][v]]; q += qv; out.trucks[v].kg += qv * p.kg; }
        o.cases[p.id] = q; o.casesTotal += q; o.kg += q * p.kg; o.revenue += q * cc.price; o.cogs += q * p.cost;
        var sh0 = model.mode === 'finance' ? 1 : r.cashShare;
        o.cashIn += q * cc.price * sh0; o.credit += q * cc.price * (1 - sh0); o.demand += cc.demand; o.commit += cc.min || 0;
        var sh = Math.max(0, (cc.min || 0) - q); o.short += sh; out.penalty += 0.5 * cc.price * sh;
        out.products[i].shipped += q; out.products[i].demand += cc.demand;
        if (cc.demand - q > 0.5) out.products[i].cuts.push({ route: r.id, cut: cc.demand - q, committed: sh, margin: cc.price - p.cost });
      }
      o.margin = o.revenue - o.cogs - o.freight;
      o.fill = o.demand > 0 ? o.casesTotal / o.demand : 1;
      o.loadFactor = o.kgCap > 0 ? o.kg / o.kgCap : 0;
      out.routes.push(o);
      out.revenue += o.revenue; out.cogs += o.cogs; out.freight += o.freight; out.cashIn += o.cashIn; out.credit += o.credit;
      out.trips += o.tripsTotal; out.cases += o.casesTotal; out.kg += o.kg; out.shortUnits += o.short; out.commitUnits += o.commit; out.demandCases += o.demand;
    }
    out.products.forEach(function (pp) { pp.short = pp.demand - pp.shipped; pp.cuts.sort(function (a, b) { return b.cut - a.cut; }); });
    out.profit = out.revenue - out.cogs - out.freight;
    out.score = out.profit - out.penalty;
    out.service = out.commitUnits > 0 ? 1 - out.shortUnits / out.commitUnits : 1;
    out.fill = out.demandCases > 0 ? out.cases / out.demandCases : 1;
    out.cashOut = out.freight;
    out.cashNet = out.cashIn - out.freight;
    return out;
  }

  // relaxed: trips continuous (one LP). quick: a smaller search, for plans that only illustrate.
  function solve(d, mode, relaxed, quick) {
    var model = buildModel(d, mode);
    var r = relaxed ? simplex(model.c, model.A, model.b) : solveMIP(model.c, model.A, model.b, model.ints, 0, quick);
    if (r.status !== 'optimal') return { status: r.status, mode: mode || 'balanced' };
    var ev = evaluate(d, model, r.x);
    ev.status = 'optimal'; ev.mode = mode || 'balanced'; ev.objective = r.z; ev.x = r.x; ev.model = model; ev.proven = relaxed ? true : !!r.proven; ev.bound = relaxed ? r.z : r.bound;
    return ev;
  }

  // Bottlenecks on the relaxation (trips continuous): one LP each, so the page stays quick, and the
  // marginal value of a resource is a continuous idea anyway.
  function bottlenecks(d) {
    var base = solve(d, 'balanced', true), list = [], v, i, j;
    if (base.status !== 'optimal') return list;
    function test(key, kind, unit, apply) {
      var d2 = clone(d), delta = apply(d2);
      if (!(delta > 0)) return;
      var r = solve(d2, 'balanced', true);
      if (r.status !== 'optimal') return;
      var gain = r.score - base.score;
      list.push({ key: key, kind: kind, unit: unit, delta: delta, gain: gain, value: gain / delta, tight: gain > 1e-3 });
    }
    for (v in d.trucks) (function (v) { test(v, 'truck', 'h', function (d2) { var dl = Math.max(1, d2.trucks[v].count * d2.trucks[v].hoursEach * 0.1); d2.trucks[v].hoursEach += dl / Math.max(1, d2.trucks[v].count); return dl; }); })(v);
    for (i = 0; i < d.products.length; i++) (function (i) { test(d.products[i].id, 'product', 'case', function (d2) { var dl = Math.max(1, d2.products[i].avail * 0.1); d2.products[i].avail += dl; return dl; }); })(i);
    for (j = 0; j < d.routes.length; j++) (function (j) { test(d.routes[j].id, 'credit', d.currency, function (d2) { var dl = Math.max(1, d2.routes[j].creditLimit * 0.1); d2.routes[j].creditLimit += dl; return dl; }); })(j);
    test('cash', 'cash', d.currency, function (d2) { var dl = Math.max(1, d2.cash.available * 0.1); d2.cash.available += dl; return dl; });
    test('demand', 'market', 'case', function (d2) { var dl = 0; d2.routes.forEach(function (r) { for (var p in r.d) { var inc = r.d[p].demand * 0.1; r.d[p].demand += inc; dl += inc; } }); return dl; });
    list.sort(function (a, b) { return b.gain - a.gain; });
    return list;
  }

  function departmentPlans(d) {
    return { balanced: solve(d, 'balanced'), sales: solve(d, 'sales', false, true), fleet: solve(d, 'fleet', false, true), finance: solve(d, 'finance', false, true) };
  }

  var SCENARIOS = {
    fuel30: function (d) { d.ops.fuelPrice *= 1.3; },
    detour: function (d) { d.routes.forEach(function (r) { if (r.id === 'aleppo' || r.id === 'hama' || (r.govs || []).indexOf('aleppo') >= 0) { r.hours *= 1.6; r.km *= 1.4; } }); },
    reeferdown: function (d) { for (var v in d.trucks) if (d.trucks[v].cold) { d.trucks[v].count = Math.max(0, d.trucks[v].count - 1); break; } },
    cheeseshort: function (d) { d.products.forEach(function (p) { if (p.cold) p.avail *= 0.6; }); },
    creditfreeze: function (d) { var big = null; d.routes.forEach(function (r) { if (!big || r.creditLimit > big.creditLimit) big = r; }); if (big) big.creditLimit = 0; },
    bigorder: function (d) { d.routes.forEach(function (r) { if (r.hours >= 9) for (var p in r.d) { r.d[p].demand *= 2; r.d[p].min = Math.round(r.d[p].demand * 0.5); } }); }
  };
  function applyScenarios(d, keys) { var d2 = clone(d); keys.forEach(function (k) { if (SCENARIOS[k]) SCENARIOS[k](d2); }); return d2; }

  var api = { solveMIP: solveMIP, sampleData: sampleData, buildModel: buildModel, evaluate: evaluate, solve: solve, bottlenecks: bottlenecks,
    departmentPlans: departmentPlans, SCENARIOS: SCENARIOS, applyScenarios: applyScenarios, tripCost: tripCost, clone: clone };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DistEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
