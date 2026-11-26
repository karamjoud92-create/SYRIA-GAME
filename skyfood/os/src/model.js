// Sky Control Room: the company as one plan. Needs LP (lp.js) and SCHEMA (schema.js). No DOM.
//
// One week: make, buy, load, ship, collect. Everything in cases.
//   produce x_p (cases, products with a line), run y_p (0/1, pays changeover hours), buy-in q_p (cases of bought goods),
//   buy b_m (materials), overtime, generator kWh, end stock inv_p, ship c_{p,r} (cases to a region),
//   short s_{p,r} (promised cases not delivered), trips t_{r,v} (whole numbers per region and truck type).
(function (root) {
  'use strict';
  var LP = root.LP || (typeof require === 'function' ? require('./lp.js') : null);
  var S = root.SCHEMA || (typeof require === 'function' ? require('./schema.js') : null);
  var clone = S.clone, byId = S.byId;

  function tripCost(D, r, v) {
    var T = D.trucks[v];
    return r.km * (T.fuelLkm * D.ops.fuelPrice + T.wearKm) + (r.fees || 0) + (r.hours + D.ops.loadingHours) * D.ops.driverHour;
  }
  function matCostPerCase(D, p) { var c = 0; for (var m in p.bom) if (D.materials[m]) c += p.bom[m] * D.materials[m].price; return c * p.upc; }

  // mode: balanced | sales | production | fleet | finance
  function buildModel(D, mode) {
    mode = mode || 'balanced';
    var cols = [], c = [], rows = [], A = [], b = [], ints = [], bins = [];
    function col(name, obj) { cols.push(name); c.push(obj || 0); return cols.length - 1; }
    var P = D.products, R = D.regions.filter(function (r) { return !r.closed; }), V = Object.keys(D.trucks), M = Object.keys(D.materials);
    var ix = { x: {}, y: {}, q: {}, b: {}, inv: {}, c: {}, short: {}, t: {}, rows: {} };
    var i, j, k, p, r, v, m;
    var finance = mode === 'finance', fleet = mode === 'fleet', production = mode === 'production', sales = mode === 'sales';
    var noMargin = fleet || production;
    for (i = 0; i < P.length; i++) {
      p = P[i]; p._mc = matCostPerCase(D, p);
      if (p.line && D.lines[p.line]) {
        ix.x[p.id] = col('x:' + p.id, production ? p.upc : noMargin ? 0 : -p._mc);
        ix.y[p.id] = col('y:' + p.id, production ? -3000 : 0); bins.push(ix.y[p.id]); ints.push(ix.y[p.id]);
      }
      if (!p.line && p.buyCost > 0 && p.buyMax > 0) ix.q[p.id] = col('q:' + p.id, noMargin ? 0 : -p.buyCost);
      ix.inv[p.id] = col('inv:' + p.id, production ? 0 : -(p.hold || 0));
      ix.c[p.id] = {}; ix.short[p.id] = {};
      for (j = 0; j < R.length; j++) {
        r = R[j]; var cc = r.d[p.id]; if (!cc || !(cc.demand > 0)) continue;
        var share = finance ? 1 : r.cashShare;
        var demand = finance ? cc.demand * r.cashShare : cc.demand;
        var min = sales ? demand : Math.min(cc.min || 0, demand);
        ix.c[p.id][r.id] = col('c:' + p.id + ':' + r.id, production ? 0.001 * cc.price : noMargin ? 0 : cc.price);
        ix.c[p.id][r.id + ':demand'] = demand; ix.c[p.id][r.id + ':share'] = share;
        if (min > 0) { ix.short[p.id][r.id] = col('short:' + p.id + ':' + r.id, -(production ? 0.0005 : 0.5) * cc.price); ix.short[p.id][r.id + ':min'] = min; }
      }
    }
    for (k = 0; k < M.length; k++) ix.b[M[k]] = col('b:' + M[k], 0);
    var OT = col('ot', production ? 0 : -D.labour.otCost), GEN = col('gen', production ? 0 : -D.power.genCost);
    for (j = 0; j < R.length; j++) { r = R[j]; ix.t[r.id] = {}; for (k = 0; k < V.length; k++) { v = V[k]; if (!(D.trucks[v].count > 0)) continue; ix.t[r.id][v] = col('t:' + r.id + ':' + v, -tripCost(D, r, v)); ints.push(ix.t[r.id][v]); } }
    var N = cols.length;
    function z() { return new Float64Array(N); }
    function row(name, coef, rhs) { ix.rows[name] = rows.length; rows.push(name); A.push(coef); b.push(rhs); }

    // Materials: used by production <= stock + arriving + bought; bought <= supplier max.
    for (k = 0; k < M.length; k++) {
      m = M[k]; var rm = z(), used = false;
      for (i = 0; i < P.length; i++) { p = P[i]; if (ix.x[p.id] !== undefined && p.bom[m] > 0) { rm[ix.x[p.id]] = p.bom[m] * p.upc; used = true; } }
      rm[ix.b[m]] = -1;
      row('mat:' + m, rm, D.materials[m].stock + D.materials[m].arriving);
      var rb = z(); rb[ix.b[m]] = 1; row('buymax:' + m, rb, D.materials[m].buyMax);
    }
    // Lines, with changeover hours for every product that runs; run only if y = 1.
    for (var L in D.lines) {
      var rl = z();
      for (i = 0; i < P.length; i++) { p = P[i]; if (p.line === L && ix.x[p.id] !== undefined) { rl[ix.x[p.id]] = p.hours * p.upc / 1000; rl[ix.y[p.id]] = p.setup; } }
      row('line:' + L, rl, D.lines[L].hours);
    }
    for (i = 0; i < P.length; i++) {
      p = P[i]; if (ix.x[p.id] === undefined) continue;
      var cap = D.lines[p.line].hours * 1000 / Math.max(p.hours * p.upc, 1e-6);
      var ry = z(); ry[ix.x[p.id]] = 1; ry[ix.y[p.id]] = -cap; row('run:' + p.id, ry, 0);
      var ry1 = z(); ry1[ix.y[p.id]] = 1; row('bin:' + p.id, ry1, 1);
    }
    // Bought-in goods ceiling.
    for (i = 0; i < P.length; i++) { p = P[i]; if (ix.q[p.id] !== undefined) { var rq = z(); rq[ix.q[p.id]] = 1; row('buyin:' + p.id, rq, p.buyMax); } }
    // People and power.
    var rL = z(); for (i = 0; i < P.length; i++) if (ix.x[P[i].id] !== undefined) rL[ix.x[P[i].id]] = P[i].labour * P[i].upc / 1000;
    rL[OT] = -1; row('labour', rL, D.labour.regular);
    var rOT = z(); rOT[OT] = 1; row('otmax', rOT, finance ? 0 : D.labour.otMax);
    var rE = z(); for (i = 0; i < P.length; i++) if (ix.x[P[i].id] !== undefined) rE[ix.x[P[i].id]] = P[i].kwh * P[i].upc / 1000;
    rE[GEN] = -1; row('power', rE, D.power.grid - D.power.baseLoad);
    var rG = z(); rG[GEN] = 1; row('genmax', rG, finance ? 0 : D.power.genMax);
    // Stock balance: inv = open + made + bought in - shipped (two rows make the equality).
    for (i = 0; i < P.length; i++) {
      p = P[i]; var re = z(), rf = z();
      re[ix.inv[p.id]] = 1; rf[ix.inv[p.id]] = -1;
      if (ix.x[p.id] !== undefined) { re[ix.x[p.id]] = -1; rf[ix.x[p.id]] = 1; }
      if (ix.q[p.id] !== undefined) { re[ix.q[p.id]] = -1; rf[ix.q[p.id]] = 1; }
      for (j = 0; j < R.length; j++) { var cj = ix.c[p.id][R[j].id]; if (cj !== undefined) { re[cj] = 1; rf[cj] = -1; } }
      row('stockA:' + p.id, re, p.open); row('stockB:' + p.id, rf, -p.open);
    }
    var rC = z(); for (i = 0; i < P.length; i++) if (P[i].cold) rC[ix.inv[P[i].id]] = 1; row('cold', rC, D.storage.coldCap);
    // Demand ceilings and promises.
    for (i = 0; i < P.length; i++) for (j = 0; j < R.length; j++) {
      p = P[i]; r = R[j]; var cj2 = ix.c[p.id][r.id]; if (cj2 === undefined) continue;
      var rd = z(); rd[cj2] = 1; row('demand:' + p.id + ':' + r.id, rd, ix.c[p.id][r.id + ':demand']);
      if (ix.short[p.id][r.id] !== undefined) { var rmn = z(); rmn[cj2] = -1; rmn[ix.short[p.id][r.id]] = -1; row('commit:' + p.id + ':' + r.id, rmn, -ix.short[p.id][r.id + ':min']); }
    }
    // Loads: all goods within all trucks sent; cold goods within refrigerated trucks sent.
    for (j = 0; j < R.length; j++) {
      r = R[j]; var ra = z(), rc = z(), anyCold = false, any = false;
      for (i = 0; i < P.length; i++) { p = P[i]; var cj3 = ix.c[p.id][r.id]; if (cj3 === undefined) continue; any = true; ra[cj3] = p.kg; if (p.cold) { rc[cj3] = p.kg; anyCold = true; } }
      if (!any) continue;
      for (v in ix.t[r.id]) { ra[ix.t[r.id][v]] = -D.trucks[v].capKg; if (D.trucks[v].cold) rc[ix.t[r.id][v]] = -D.trucks[v].capKg; }
      row('load:' + r.id, ra, 0);
      if (anyCold) row('loadcold:' + r.id, rc, 0);
    }
    for (k = 0; k < V.length; k++) {
      v = V[k]; if (!(D.trucks[v].count > 0)) continue;
      var rh = z(); for (j = 0; j < R.length; j++) if (ix.t[R[j].id][v] !== undefined) rh[ix.t[R[j].id][v]] = R[j].hours + D.ops.loadingHours;
      row('hours:' + v, rh, D.trucks[v].count * D.trucks[v].hoursEach);
    }
    // Credit per region, and the week's cash: spending is paid from cash in hand plus what is collected on delivery.
    var rK = z();
    for (k = 0; k < M.length; k++) rK[ix.b[M[k]]] = D.materials[M[k]].price;
    for (i = 0; i < P.length; i++) if (ix.q[P[i].id] !== undefined) rK[ix.q[P[i].id]] = P[i].buyCost;
    rK[OT] = D.labour.otCost; rK[GEN] = D.power.genCost;
    for (j = 0; j < R.length; j++) {
      r = R[j]; var rcr = z();
      for (i = 0; i < P.length; i++) { p = P[i]; var cj4 = ix.c[p.id][r.id]; if (cj4 === undefined) continue; var sh = ix.c[p.id][r.id + ':share']; rcr[cj4] = (1 - sh) * r.d[p.id].price; rK[cj4] = -sh * r.d[p.id].price; }
      for (v in ix.t[r.id]) rK[ix.t[r.id][v]] = tripCost(D, r, v);
      row('credit:' + r.id, rcr, r.creditLimit);
    }
    row('cash', rK, Math.max(0, D.cash.available - D.cash.buffer) * (finance ? 0.5 : 1));
    return { c: c, A: A, b: b, cols: cols, rows: rows, ints: ints, bins: bins, ix: ix, OT: OT, GEN: GEN, mode: mode, regions: R };
  }

  // Everything a GM reads, from one solution. Always judged with true prices and the real promises.
  function evaluate(D, model, x) {
    var P = D.products, R = model.regions, V = Object.keys(D.trucks), ix = model.ix, i, j, k, p, r, v;
    var out = { mode: model.mode, products: [], regions: [], materials: [], trucks: {}, lines: {},
      revenue: 0, matCost: 0, buyIn: 0, purchases: 0, otHours: 0, otCost: 0, genKwh: 0, genCost: 0, freight: 0, holding: 0,
      cashIn: 0, credit: 0, trips: 0, km: 0, casesShipped: 0, kg: 0, unitsMade: 0, casesMade: 0, runs: 0, labourHours: 0, kwh: D.power.baseLoad,
      shortCases: 0, promisedCases: 0, penalty: 0, demandCases: 0, coldUsed: 0 };
    for (var L in D.lines) out.lines[L] = { hours: 0, setup: 0, cap: D.lines[L].hours };
    for (k = 0; k < V.length; k++) out.trucks[V[k]] = { trips: 0, hours: 0, cap: D.trucks[V[k]].count * D.trucks[V[k]].hoursEach, kg: 0, kgCap: 0, count: D.trucks[V[k]].count };
    var byRegion = {};
    for (j = 0; j < R.length; j++) {
      r = R[j];
      var o = { id: r.id, trips: {}, tripsTotal: 0, cases: {}, casesTotal: 0, kg: 0, kgCap: 0, revenue: 0, cogs: 0, freight: 0, cashIn: 0, credit: 0, demand: 0, promised: 0, short: 0, hours: r.hours, km: r.km };
      for (v in ix.t[r.id]) {
        var tr = x[ix.t[r.id][v]]; o.trips[v] = tr; o.tripsTotal += tr; o.freight += tr * tripCost(D, r, v); o.kgCap += tr * D.trucks[v].capKg;
        out.trucks[v].trips += tr; out.trucks[v].hours += tr * (r.hours + D.ops.loadingHours); out.trucks[v].kgCap += tr * D.trucks[v].capKg; out.km += tr * r.km;
      }
      byRegion[r.id] = o; out.regions.push(o);
    }
    for (i = 0; i < P.length; i++) {
      p = P[i];
      var made = ix.x[p.id] !== undefined ? x[ix.x[p.id]] : 0, bought = ix.q[p.id] !== undefined ? x[ix.q[p.id]] : 0;
      var pr = { id: p.id, made: made, units: made * p.upc, bought: bought, runs: ix.y[p.id] !== undefined ? x[ix.y[p.id]] > 0.5 : false, inv: x[ix.inv[p.id]], open: p.open, shipped: 0, demand: 0, promised: 0, short: 0, revenue: 0, cuts: [], matCost: made * p._mc, line: p.line };
      out.casesMade += made; out.unitsMade += pr.units; out.matCost += pr.matCost; out.buyIn += bought * (p.buyCost || 0);
      if (p.line && D.lines[p.line]) { out.lines[p.line].hours += made * p.hours * p.upc / 1000; if (pr.runs) { out.lines[p.line].setup += p.setup; out.runs++; } }
      out.labourHours += made * p.labour * p.upc / 1000; out.kwh += made * p.kwh * p.upc / 1000;
      out.holding += pr.inv * (p.hold || 0); if (p.cold) out.coldUsed += pr.inv;
      for (j = 0; j < R.length; j++) {
        r = R[j]; var cc = r.d[p.id]; if (!cc || !(cc.demand > 0)) continue;
        var q = ix.c[p.id][r.id] !== undefined ? x[ix.c[p.id][r.id]] : 0, o2 = byRegion[r.id];
        var sh = Math.max(0, Math.min(cc.min || 0, cc.demand) - q);
        var sh0 = model.mode === 'finance' ? 1 : r.cashShare;   // finance-first sells to cash payers only
        o2.cases[p.id] = q; o2.casesTotal += q; o2.kg += q * p.kg; o2.revenue += q * cc.price; o2.cashIn += q * cc.price * sh0; o2.credit += q * cc.price * (1 - sh0);
        o2.demand += cc.demand; o2.promised += Math.min(cc.min || 0, cc.demand); o2.short += sh;
        pr.shipped += q; pr.demand += cc.demand; pr.promised += Math.min(cc.min || 0, cc.demand); pr.short += sh; pr.revenue += q * cc.price;
        out.penalty += 0.5 * cc.price * sh;
        if (cc.demand - q > 0.5) pr.cuts.push({ region: r.id, cut: cc.demand - q, promised: sh, price: cc.price });
        for (v in o2.trips) out.trucks[v].kg += 0;   // kg per truck type is split below
      }
      pr.cuts.sort(function (a, b2) { return b2.cut - a.cut; });
      out.products.push(pr);
    }
    // Truck kg: assign each region's kg to its trucks proportionally to capacity sent (display only).
    out.regions.forEach(function (o) { var capSum = 0; for (v in o.trips) capSum += o.trips[v] * D.trucks[v].capKg; if (capSum > 0) for (v in o.trips) out.trucks[v].kg += o.kg * (o.trips[v] * D.trucks[v].capKg / capSum); });
    out.regions.forEach(function (o) {
      o.margin = o.revenue - o.freight; o.fill = o.demand > 0 ? o.casesTotal / o.demand : 1; o.loadFactor = o.kgCap > 0 ? o.kg / o.kgCap : 0;
      out.revenue += o.revenue; out.freight += o.freight; out.cashIn += o.cashIn; out.credit += o.credit; out.trips += o.tripsTotal; out.casesShipped += o.casesTotal; out.kg += o.kg;
      out.shortCases += o.short; out.promisedCases += o.promised; out.demandCases += o.demand;
    });
    for (var mm in D.materials) {
      var use = 0; for (i = 0; i < P.length; i++) { p = P[i]; if (ix.x[p.id] !== undefined && p.bom[mm] > 0) use += p.bom[mm] * p.upc * x[ix.x[p.id]]; }
      var buy = x[ix.b[mm]], Mm = D.materials[mm];
      out.purchases += buy * Mm.price;
      out.materials.push({ id: mm, use: use, buy: buy, have: Mm.stock + Mm.arriving, left: Mm.stock + Mm.arriving + buy - use, spend: buy * Mm.price });
    }
    out.otHours = x[model.OT]; out.otCost = out.otHours * D.labour.otCost; out.genKwh = x[model.GEN]; out.genCost = out.genKwh * D.power.genCost;
    out.gridKwh = Math.min(out.kwh, D.power.grid);
    out.profit = out.revenue - out.matCost - out.buyIn - out.otCost - out.genCost - out.freight - out.holding;
    out.score = out.profit - out.penalty;
    out.cashOut = out.purchases + out.buyIn + out.otCost + out.genCost + out.freight;
    out.cashEnd = D.cash.available - out.cashOut + out.cashIn;
    out.service = out.promisedCases > 0 ? 1 - out.shortCases / out.promisedCases : 1;
    out.fill = out.demandCases > 0 ? out.casesShipped / out.demandCases : 1;
    return out;
  }

  // relaxed: trips and runs may be fractions (one LP). budget: LP solves for the whole-number search.
  function solve(D, mode, opts) {
    opts = opts || {};
    var model = buildModel(D, mode);
    var r = opts.relaxed ? LP.simplex(model.c, model.A, model.b) : LP.solveMIP(model.c, model.A, model.b, model.ints, { budget: opts.budget || 90, onProgress: opts.onProgress });
    if (r.status !== 'optimal') return { status: r.status, mode: mode || 'balanced' };
    var ev = evaluate(D, model, r.x);
    ev.status = 'optimal'; ev.objective = r.z; ev.proven = opts.relaxed ? true : !!r.proven; ev.bound = opts.relaxed ? r.z : r.bound; ev.relaxed = !!opts.relaxed; ev.lps = r.lps || 1;
    if (opts.keep) { ev.x = r.x; ev.model = model; ev.duals = r.duals; }
    return ev;
  }

  // ------------------------------------------------------------------ what is in the way
  // From the duals of the relaxation: value of one more unit of each resource, and the gain from 10% more of it.
  // The top few are then confirmed by actually re-planning with 10% more.
  function bottlenecks(D, opts) {
    opts = opts || {};
    var model = buildModel(D, 'balanced');
    var r = LP.simplex(model.c, model.A, model.b);
    if (r.status !== 'optimal') return [];
    var ix = model.ix, list = [], seen = {}, i;
    function add(key, kind, unit, rhs, dual, extra) { if (!(rhs > 0)) return; var gain = dual * rhs * 0.1; var it = { key: key, kind: kind, unit: unit, value: dual, gain: gain, rhs: rhs, tight: gain > 1e-6 }; if (extra) for (var k in extra) it[k] = extra[k]; list.push(it); }
    function dual(name) { var k = ix.rows[name]; return k === undefined ? 0 : r.duals[k]; }
    for (var L in D.lines) add(L, 'line', 'h', D.lines[L].hours, dual('line:' + L));
    add('labour', 'labour', 'h', D.labour.regular, dual('labour'));
    add('otmax', 'otmax', 'h', D.labour.otMax, dual('otmax'));
    add('power', 'power', 'kWh', D.power.grid, dual('power'));
    add('genmax', 'genmax', 'kWh', D.power.genMax, dual('genmax'));
    add('cold', 'cold', 'case', D.storage.coldCap, dual('cold'));
    for (var m in D.materials) { var M = D.materials[m]; if (M.buyMax > 0) add(m, 'supply', M.unit, M.buyMax, dual('buymax:' + m)); else add(m, 'stock', M.unit, M.stock + M.arriving, dual('mat:' + m)); }
    D.products.forEach(function (p) { if (!p.line && p.buyMax > 0) add(p.id, 'buyin', 'case', p.buyMax, dual('buyin:' + p.id)); });
    for (var v in D.trucks) if (D.trucks[v].count > 0) add(v, 'truck', 'h', D.trucks[v].count * D.trucks[v].hoursEach, dual('hours:' + v));
    model.regions.forEach(function (rg) { add(rg.id, 'credit', D.currency, rg.creditLimit, dual('credit:' + rg.id)); });
    add('cash', 'cash', D.currency, Math.max(0, D.cash.available - D.cash.buffer), dual('cash'));
    // Market: the value of 10% more demand everywhere, from the demand rows.
    var mg = 0, md = 0;
    model.regions.forEach(function (rg) { D.products.forEach(function (p) { var cc = rg.d[p.id]; if (cc && cc.demand > 0) { mg += dual('demand:' + p.id + ':' + rg.id) * cc.demand * 0.1; md += cc.demand * 0.1; } }); });
    if (md > 0) list.push({ key: 'demand', kind: 'market', unit: 'case', value: mg / md, gain: mg, rhs: md * 10, tight: mg > 1e-6 });
    list.sort(function (a, b) { return b.gain - a.gain; });
    // Confirm the top few by really giving them 10% more.
    var base = evaluate(D, model, r.x), confirm = Math.min(opts.confirm === undefined ? 3 : opts.confirm, list.length);
    for (i = 0; i < confirm; i++) {
      var it = list[i]; if (!it.tight) break;
      var D2 = clone(D), delta = it.rhs * 0.1;
      if (it.kind === 'line') D2.lines[it.key].hours += delta;
      else if (it.kind === 'labour') D2.labour.regular += delta;
      else if (it.kind === 'otmax') D2.labour.otMax += delta;
      else if (it.kind === 'power') D2.power.grid += delta;
      else if (it.kind === 'genmax') D2.power.genMax += delta;
      else if (it.kind === 'cold') D2.storage.coldCap += delta;
      else if (it.kind === 'supply') D2.materials[it.key].buyMax += delta;
      else if (it.kind === 'stock') D2.materials[it.key].arriving += delta;
      else if (it.kind === 'buyin') byId(D2.products, it.key).buyMax += delta;
      else if (it.kind === 'truck') D2.trucks[it.key].hoursEach += delta / Math.max(1, D2.trucks[it.key].count);
      else if (it.kind === 'credit') byId(D2.regions, it.key).creditLimit += delta;
      else if (it.kind === 'cash') D2.cash.available += delta;
      else if (it.kind === 'market') D2.regions.forEach(function (rg) { for (var p in rg.d) rg.d[p].demand *= 1.1; });
      var r2 = solve(D2, 'balanced', { relaxed: true });
      if (r2.status === 'optimal') { it.gain = r2.score - base.score; it.value = it.gain / delta; it.tight = it.gain > 1e-3; it.confirmed = true; }
    }
    // Physical and financial limits first; 'more buyers' is listed, but last among the things that bind.
    list.sort(function (a, b) { if ((a.kind === 'market') !== (b.kind === 'market') && a.tight && b.tight) return a.kind === 'market' ? 1 : -1; return b.gain - a.gain; });
    return list;
  }

  function departmentPlans(D, budget, base) {
    var q = { budget: budget || 40 };
    return { balanced: base || solve(D, 'balanced', q), sales: solve(D, 'sales', q), production: solve(D, 'production', q), fleet: solve(D, 'fleet', q), finance: solve(D, 'finance', q) };
  }

  // ------------------------------------------------------------------ what-ifs
  var SCENARIOS = {
    powercut: function (D) { D.power.grid *= 0.5; },
    fuel30: function (D) { D.ops.fuelPrice *= 1.3; },
    devalue: function (D) {
      D.regions.forEach(function (r) { if (r.id !== 'export' && !(r.govs && r.govs.length === 0)) { for (var p in r.d) r.d[p].price /= 1.2; r.fees /= 1.2; } });
      for (var m in D.materials) if (!D.materials[m].imported) D.materials[m].price /= 1.2;
      D.labour.otCost /= 1.2; D.ops.driverHour /= 1.2;
    },
    shiplate: function (D) { for (var m in D.materials) if (D.materials[m].imported) D.materials[m].arriving = 0; },
    reeferdown: function (D) { for (var v in D.trucks) if (D.trucks[v].cold) { D.trucks[v].count = Math.max(0, D.trucks[v].count - 1); break; } },
    detour: function (D) { D.regions.forEach(function (r) { if ((r.govs || []).indexOf('aleppo') >= 0 || (r.govs || []).indexOf('hama') >= 0) { r.hours *= 1.6; r.km *= 1.4; } }); },
    bigexport: function (D) { D.regions.forEach(function (r) { if (!(r.govs && r.govs.length)) for (var p in r.d) { r.d[p].demand *= 2; r.d[p].min = Math.round(r.d[p].demand * 0.5); } }); },
    latepayer: function (D) { D.cash.available *= 0.7; },
    creditfreeze: function (D) { var big = null; D.regions.forEach(function (r) { if (!big || r.creditLimit > big.creditLimit) big = r; }); if (big) big.creditLimit = 0; }
  };
  function applyScenarios(D, keys) { var D2 = clone(D); keys.forEach(function (k) { if (SCENARIOS[k]) SCENARIOS[k](D2); }); return D2; }

  // ------------------------------------------------------------------ decisions that come to the GM
  // Each card: a question, two or three options, each option a list of small changes to the data and a preview
  // (re-planned with trips as fractions, for speed). Chosen options become overrides on the company data.
  function applyPatches(D, patches) {
    var D2 = clone(D);
    patches.forEach(function (pt) {
      var parts = pt.path.split('.'), o = D2;
      for (var i = 0; i < parts.length - 1; i++) { if (o[parts[i]] === undefined) return; o = o[parts[i]]; }
      var k = parts[parts.length - 1];
      if (pt.op === 'set') o[k] = pt.value; else if (pt.op === 'mul') o[k] = (o[k] || 0) * pt.value; else if (pt.op === 'add') o[k] = (o[k] || 0) + pt.value;
    });
    return D2;
  }
  function regionIndex(D, id) { for (var i = 0; i < D.regions.length; i++) if (D.regions[i].id === id) return i; return -1; }
  function productIndex(D, id) { for (var i = 0; i < D.products.length; i++) if (D.products[i].id === id) return i; return -1; }

  function decisionDeck(D, base, bn, opts) {
    opts = opts || {};
    var cards = [], i;
    bn = bn || [];
    function card(c) { cards.push(c); }
    var tight = bn.filter(function (b) { return b.tight; });
    // 1. Credit line that binds.
    var cr = tight.filter(function (b) { return b.kind === 'credit'; })[0];
    if (cr) { var ri = regionIndex(D, cr.key); if (ri >= 0) card({ id: 'credit:' + cr.key, kind: 'credit', region: cr.key, stake: cr.gain * 2.5,
      options: [{ id: 'keep', patches: [] }, { id: 'plus25', patches: [{ op: 'mul', path: 'regions.' + ri + '.creditLimit', value: 1.25 }] }, { id: 'plus50', patches: [{ op: 'mul', path: 'regions.' + ri + '.creditLimit', value: 1.5 }] }] }); }
    // 2. Overtime binds.
    var ot = tight.filter(function (b) { return b.kind === 'otmax'; })[0];
    if (ot && base.otHours > 0.5) card({ id: 'overtime', kind: 'overtime', stake: ot.gain * 5, options: [{ id: 'keep', patches: [] }, { id: 'plus100', patches: [{ op: 'add', path: 'labour.otMax', value: 100 }] }, { id: 'plus200', patches: [{ op: 'add', path: 'labour.otMax', value: 200 }] }] });
    // 3. Generator binds.
    var gm = tight.filter(function (b) { return b.kind === 'genmax'; })[0];
    if (gm) card({ id: 'generator', kind: 'generator', stake: gm.gain * 5, options: [{ id: 'keep', patches: [] }, { id: 'plus50', patches: [{ op: 'mul', path: 'power.genMax', value: 1.5 }] }] });
    // 4. Scarce product: who gets it.
    var scarce = null;
    base.products.forEach(function (p) { var cut = p.demand - p.shipped; if (cut > 0.5 && p.cuts.length >= 2 && (!scarce || cut * (p.revenue / Math.max(1, p.shipped)) > scarce.v)) scarce = { p: p, v: cut * (p.revenue / Math.max(1, p.shipped)) }; });
    if (scarce) {
      var pi = productIndex(D, scarce.p.id), big = scarce.p.cuts[0], bri = regionIndex(D, big.region);
      var spread = []; D.regions.forEach(function (r, j) { var cc = r.d[scarce.p.id]; if (cc && cc.demand > 0) spread.push({ op: 'set', path: 'regions.' + j + '.d.' + scarce.p.id + '.min', value: Math.round(cc.demand * 0.5) }); });
      card({ id: 'scarce:' + scarce.p.id, kind: 'scarce', product: scarce.p.id, region: big.region, stake: scarce.v, options: [
        { id: 'margin', patches: [] },
        { id: 'protect', patches: [{ op: 'set', path: 'regions.' + bri + '.d.' + scarce.p.id + '.min', value: D.regions[bri].d[scarce.p.id].demand }] },
        { id: 'spread', patches: spread }] });
    }
    // 5. Far region served: worth the truck?
    var far = base.regions.filter(function (o) { return o.tripsTotal > 0.5 && o.hours >= 12; }).sort(function (a, b) { return a.margin - b.margin; })[0];
    if (far) { var fri = regionIndex(D, far.id); card({ id: 'far:' + far.id, kind: 'far', region: far.id, stake: Math.abs(far.margin), options: [{ id: 'go', patches: [] }, { id: 'skip', patches: [{ op: 'set', path: 'regions.' + fri + '.closed', value: true }] }] }); }
    // 6. Material supply binds: rush order.
    var sup = tight.filter(function (b) { return b.kind === 'supply'; })[0];
    if (sup) card({ id: 'rush:' + sup.key, kind: 'rush', material: sup.key, stake: sup.gain * 3, options: [{ id: 'no', patches: [] }, { id: 'rush', patches: [{ op: 'mul', path: 'materials.' + sup.key + '.buyMax', value: 1.3 }, { op: 'mul', path: 'materials.' + sup.key + '.price', value: 1.2 }] }] });
    // 7. A loss-making promise: price below material cost plus freight share.
    var loss = null;
    D.regions.forEach(function (r, j) { D.products.forEach(function (p) { var cc = r.d[p.id]; if (!cc || !(cc.min > 0)) return; var unitCost = (p.line ? p._mc || matCostPerCase(D, p) : p.buyCost) + (r.km > 0 ? 0.02 * r.km * p.kg / 1000 : 0) + 0.3; if (cc.price < unitCost * 1.05) { var l = (unitCost - cc.price) * cc.min; if (!loss || l > loss.l) loss = { l: l, ri: j, pid: p.id, r: r.id }; } }); });
    if (loss) card({ id: 'loss:' + loss.r + ':' + loss.pid, kind: 'loss', region: loss.r, product: loss.pid, stake: loss.l * 4, options: [{ id: 'keep', patches: [] }, { id: 'drop', patches: [{ op: 'set', path: 'regions.' + loss.ri + '.d.' + loss.pid + '.min', value: 0 }, { op: 'set', path: 'regions.' + loss.ri + '.d.' + loss.pid + '.demand', value: 0 }] }] });
    // 8. A line binds: add a shift.
    var ln = tight.filter(function (b) { return b.kind === 'line'; })[0];
    if (ln) card({ id: 'shift:' + ln.key, kind: 'shift', line: ln.key, stake: ln.gain * 3, options: [{ id: 'keep', patches: [] }, { id: 'plus15', patches: [{ op: 'add', path: 'lines.' + ln.key + '.hours', value: 15 }, { op: 'add', path: 'labour.regular', value: 60 }] }] });
    cards.sort(function (a, b) { return b.stake - a.stake; });
    cards = cards.slice(0, opts.max || 4);
    // Previews: re-plan each option with trips as fractions.
    var baseRel = solve(D, 'balanced', { relaxed: true });
    cards.forEach(function (cd) {
      cd.options.forEach(function (op) {
        var r = op.patches.length ? solve(applyPatches(D, op.patches), 'balanced', { relaxed: true }) : baseRel;
        op.preview = r.status === 'optimal' ? { profit: r.profit - baseRel.profit, cashEnd: r.cashEnd - baseRel.cashEnd, credit: r.credit - baseRel.credit, service: r.service - baseRel.service, shortCases: r.shortCases - baseRel.shortCases, trips: r.trips - baseRel.trips } : null;
      });
    });
    return cards;
  }

  var api = { buildModel: buildModel, evaluate: evaluate, solve: solve, bottlenecks: bottlenecks, departmentPlans: departmentPlans, SCENARIOS: SCENARIOS, applyScenarios: applyScenarios,
    decisionDeck: decisionDeck, applyPatches: applyPatches, tripCost: tripCost, matCostPerCase: matCostPerCase };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MODEL = api;
})(typeof self !== 'undefined' ? self : (typeof window !== 'undefined' ? window : globalThis));
