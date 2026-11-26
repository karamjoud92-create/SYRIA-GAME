// Sky Food weekly decision engine. Pure logic, no DOM. Runs in the browser and in Node.
//
// The GM's problem: one weekly plan that respects every department's constraints at once.
// We write that plan as a small linear program (plus a yes/no per product for changeovers),
// solve it, and then ask the model two more questions the GM cares about:
//   1. which constraint is actually holding the company back this week, and what one more
//      unit of it is worth (bottlenecks), and
//   2. what the company would lose if one department's instinct ran the week (department plans).
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------------------
  // LP solver: dense two-phase simplex with Bland's rule.
  //   maximize  c·x   subject to  A x <= b,  x >= 0.
  // Rows with negative b get an artificial variable (phase 1). Bland's rule is slow but
  // cannot cycle; our models have ~80 columns, so it does not matter.
  // ---------------------------------------------------------------------------------------
  var EPS = 1e-9;

  function simplex(c, A, b) {
    var m = A.length, n = c.length;
    var neg = [], k = 0, i, j;
    for (i = 0; i < m; i++) { neg[i] = b[i] < -EPS; if (neg[i]) k++; }
    var W = n + m + k + 1;               // vars, slacks, artificials, rhs
    var T = [], basis = new Array(m), ai = 0;
    for (i = 0; i < m; i++) {
      var row = new Float64Array(W), sgn = neg[i] ? -1 : 1;
      for (j = 0; j < n; j++) row[j] = sgn * A[i][j];
      row[n + i] = sgn;
      if (neg[i]) { row[n + m + ai] = 1; basis[i] = n + m + ai; ai++; } else basis[i] = n + i;
      row[W - 1] = sgn * b[i];
      T.push(row);
    }
    function pivot(r, col) {
      var pr = T[r], pv = pr[col], jj, ii;
      for (jj = 0; jj < W; jj++) pr[jj] /= pv;
      for (ii = 0; ii < m; ii++) if (ii !== r) {
        var f = T[ii][col];
        if (Math.abs(f) > EPS) { var ro = T[ii]; for (jj = 0; jj < W; jj++) ro[jj] -= f * pr[jj]; }
      }
      basis[r] = col;
    }
    // zrow holds reduced costs: zrow[j] = -c_j + c_B B^-1 A_j ; optimal when all >= 0.
    function run(zrow, maxCol) {
      for (var iter = 0; iter < 5000; iter++) {
        var enter = -1, most = -EPS;
        if (iter < 300) { for (j = 0; j < maxCol; j++) if (zrow[j] < most) { most = zrow[j]; enter = j; } }   // Dantzig
        else { for (j = 0; j < maxCol; j++) if (zrow[j] < -EPS) { enter = j; break; } }              // Bland: cannot cycle
        if (enter < 0) return 'optimal';
        var leave = -1, best = Infinity;
        for (i = 0; i < m; i++) {
          var a = T[i][enter];
          if (a > EPS) {
            var ratio = T[i][W - 1] / a;
            if (ratio < best - EPS || (Math.abs(ratio - best) <= EPS && basis[i] < basis[leave])) { best = ratio; leave = i; }
          }
        }
        if (leave < 0) return 'unbounded';
        pivot(leave, enter);
        var f = zrow[enter];
        for (j = 0; j < W; j++) zrow[j] -= f * T[leave][j];
      }
      return 'iterations';
    }
    // Phase 1: maximize -(sum of artificials).
    if (k > 0) {
      var z1 = new Float64Array(W);
      for (j = n + m; j < W - 1; j++) z1[j] = 1;
      for (i = 0; i < m; i++) if (basis[i] >= n + m) for (j = 0; j < W; j++) z1[j] -= T[i][j];
      var st1 = run(z1, W - 1);
      if (st1 !== 'optimal' || -z1[W - 1] > 1e-6) return { status: 'infeasible' };
      // Drive leftover artificials out of the basis.
      for (i = 0; i < m; i++) if (basis[i] >= n + m) {
        var col = -1;
        for (j = 0; j < n + m; j++) if (Math.abs(T[i][j]) > 1e-7) { col = j; break; }
        if (col >= 0) pivot(i, col);          // degenerate row: rhs is 0, any pivot is fine
      }
    }
    // Phase 2: the real objective.
    var z = new Float64Array(W);
    for (j = 0; j < n; j++) z[j] = -c[j];
    for (i = 0; i < m; i++) { var cb = basis[i] < n ? c[basis[i]] : 0; if (cb) for (j = 0; j < W; j++) z[j] += cb * T[i][j]; }
    var st = run(z, n + m);
    if (st !== 'optimal') return { status: st };
    var x = new Float64Array(n);
    for (i = 0; i < m; i++) if (basis[i] < n) x[basis[i]] = T[i][W - 1];
    return { status: 'optimal', x: x, z: z[W - 1] };
  }

  // Branch and bound over 0/1 variables. Few binaries (one per product), so depth-first is fine.
  function solveMILP(c, A, b, bins) {
    var best = null, nodes = 0;
    solveMILP.nodes = 0;
    function rec(A2, b2) {
      nodes++;
      if (nodes > 400) return;
      var r = simplex(c, A2, b2);
      if (r.status !== 'optimal') return;
      if (best && r.z <= best.z + 1e-7) return;
      var frac = -1, dist = Infinity;
      for (var t = 0; t < bins.length; t++) {
        var v = r.x[bins[t]], d = Math.abs(v - Math.round(v));
        if (d > 1e-6 && d < dist) { dist = d; frac = bins[t]; }   // closest to integral first: cheap pruning
      }
      if (frac < 0) { best = r; return; }
      var n = c.length;
      var r0 = new Float64Array(n); r0[frac] = 1;                   // y <= 0
      var r1 = new Float64Array(n); r1[frac] = -1;                  // -y <= -1
      var up = r.x[frac] >= 0.5;
      rec(A2.concat([up ? r1 : r0]), b2.concat([up ? -1 : 0]));
      rec(A2.concat([up ? r0 : r1]), b2.concat([up ? 0 : -1]));
    }
    if (bins.length) {                       // incumbent: force every binary to 1, a plain LP
      var A1 = A.slice(), b1 = b.slice();
      for (var q = 0; q < bins.length; q++) { var rr = new Float64Array(c.length); rr[bins[q]] = -1; A1.push(rr); b1.push(-1); }
      var r1 = simplex(c, A1, b1);
      if (r1.status === 'optimal') best = r1;
    }
    rec(A, b);
    solveMILP.nodes = nodes;
    return best || { status: 'infeasible' };
  }

  // ---------------------------------------------------------------------------------------
  // Sample company data. EXAMPLE FIGURES ONLY: shaped like a cheese + mouneh plant so the tool
  // opens in a working state. Every number is meant to be replaced by the real one.
  // ---------------------------------------------------------------------------------------
  var CHANNELS = ['retail', 'wholesale', 'export'];

  function sampleData() {
    return {
      v: 1,
      currency: 'USD',
      week: '',
      channels: CHANNELS.slice(),
      products: [
        { id: 'tri', name: { en: 'Triangle cheese, box of 8', ar: 'جبنة مثلثات، علبة 8' }, line: 'cheese', cold: true, open: 1500,
          hours: 5, labour: 40, kwh: 40, setup: 1.5, hold: 0.03,
          bom: { milkpowder: 0.045, fat: 0.035, salts: 0.003, foilbox: 1 },
          ch: { retail: { price: 1.10, demand: 12000, min: 4000 }, wholesale: { price: 0.85, demand: 15000, min: 6000 }, export: { price: 1.05, demand: 5000, min: 0 } } },
        { id: 's200', name: { en: 'Spreadable cheese, 200 g tub', ar: 'جبنة قابلة للدهن، علبة 200 غ' }, line: 'cheese', cold: true, open: 800,
          hours: 4, labour: 35, kwh: 35, setup: 1, hold: 0.03,
          bom: { milkpowder: 0.07, fat: 0.06, salts: 0.004, tub200: 1 },
          ch: { retail: { price: 1.30, demand: 5000, min: 1500 }, wholesale: { price: 1.10, demand: 6000, min: 2000 }, export: { price: 1.25, demand: 2000, min: 0 } } },
        { id: 's500', name: { en: 'Spreadable cheese, 500 g tub', ar: 'جبنة قابلة للدهن، علبة 500 غ' }, line: 'cheese', cold: true, open: 300,
          hours: 6, labour: 38, kwh: 45, setup: 1, hold: 0.05,
          bom: { milkpowder: 0.17, fat: 0.15, salts: 0.01, tub500: 1 },
          ch: { retail: { price: 2.90, demand: 2000, min: 500 }, wholesale: { price: 1.45, demand: 4000, min: 1000 }, export: { price: 2.80, demand: 1000, min: 0 } } },
        { id: 'makdous', name: { en: 'Makdous, 650 g jar', ar: 'مكدوس، مرطبان 650 غ' }, line: 'jar', cold: false, open: 400,
          hours: 8, labour: 120, kwh: 20, setup: 2, hold: 0.02,
          bom: { eggplant: 0.5, walnut: 0.06, oliveoil: 0.25, jar: 1, lid: 1 },
          ch: { retail: { price: 5.50, demand: 2500, min: 800 }, wholesale: { price: 4.80, demand: 3000, min: 1000 }, export: { price: 6.20, demand: 2000, min: 500 } } },
        { id: 'muhammara', name: { en: 'Muhammara, 300 g jar', ar: 'محمّرة، مرطبان 300 غ' }, line: 'jar', cold: false, open: 200,
          hours: 5, labour: 70, kwh: 15, setup: 1.5, hold: 0.02,
          bom: { pepper: 0.25, walnut: 0.04, oliveoil: 0.05, jar: 1, lid: 1 },
          ch: { retail: { price: 3.20, demand: 2000, min: 500 }, wholesale: { price: 2.80, demand: 2500, min: 500 }, export: { price: 3.80, demand: 1500, min: 0 } } },
        { id: 'pickles', name: { en: 'Mixed pickles, 650 g jar', ar: 'مخلل مشكّل، مرطبان 650 غ' }, line: 'jar', cold: false, open: 600,
          hours: 4, labour: 60, kwh: 10, setup: 1, hold: 0.01,
          bom: { vegetables: 0.45, jar: 1, lid: 1 },
          ch: { retail: { price: 2.00, demand: 3000, min: 500 }, wholesale: { price: 1.70, demand: 4000, min: 1000 }, export: { price: 2.40, demand: 1000, min: 0 } } },
        { id: 'jam', name: { en: 'Apricot jam, 400 g jar', ar: 'مربى مشمش، مرطبان 400 غ' }, line: 'jar', cold: false, open: 300,
          hours: 4, labour: 60, kwh: 18, setup: 1, hold: 0.01,
          bom: { fruit: 0.35, sugar: 0.2, jar: 1, lid: 1 },
          ch: { retail: { price: 2.60, demand: 2500, min: 500 }, wholesale: { price: 2.20, demand: 3000, min: 500 }, export: { price: 3.00, demand: 800, min: 0 } } }
      ],
      materials: {
        milkpowder: { name: { en: 'Milk powder', ar: 'حليب بودرة' }, unit: 'kg', stock: 1200, arriving: 1500, price: 3.60, buyMax: 1500, imported: true },
        fat: { name: { en: 'Butter / vegetable fat', ar: 'زبدة / دهن نباتي' }, unit: 'kg', stock: 900, arriving: 0, price: 2.40, buyMax: 1500, imported: true },
        salts: { name: { en: 'Emulsifying salts', ar: 'أملاح استحلاب' }, unit: 'kg', stock: 150, arriving: 0, price: 9.00, buyMax: 300, imported: true },
        foilbox: { name: { en: 'Foil + triangle box', ar: 'قصدير + علبة مثلثات' }, unit: 'pc', stock: 15000, arriving: 0, price: 0.07, buyMax: 25000, imported: true },
        tub200: { name: { en: 'Tub 200 g', ar: 'علبة 200 غ' }, unit: 'pc', stock: 6000, arriving: 0, price: 0.09, buyMax: 12000, imported: true },
        tub500: { name: { en: 'Tub 500 g', ar: 'علبة 500 غ' }, unit: 'pc', stock: 2000, arriving: 0, price: 0.16, buyMax: 6000, imported: true },
        eggplant: { name: { en: 'Baby eggplant', ar: 'باذنجان صغير' }, unit: 'kg', stock: 600, arriving: 0, price: 0.45, buyMax: 2500, imported: false },
        walnut: { name: { en: 'Walnuts', ar: 'جوز' }, unit: 'kg', stock: 120, arriving: 0, price: 7.00, buyMax: 300, imported: false },
        oliveoil: { name: { en: 'Olive oil', ar: 'زيت زيتون' }, unit: 'L', stock: 500, arriving: 0, price: 4.50, buyMax: 1500, imported: false },
        pepper: { name: { en: 'Red pepper paste', ar: 'دبس فليفلة' }, unit: 'kg', stock: 300, arriving: 0, price: 1.80, buyMax: 1500, imported: false },
        vegetables: { name: { en: 'Pickling vegetables', ar: 'خضار للتخليل' }, unit: 'kg', stock: 800, arriving: 0, price: 0.50, buyMax: 3000, imported: false },
        fruit: { name: { en: 'Apricots', ar: 'مشمش' }, unit: 'kg', stock: 400, arriving: 0, price: 0.90, buyMax: 2000, imported: false },
        sugar: { name: { en: 'Sugar', ar: 'سكر' }, unit: 'kg', stock: 500, arriving: 0, price: 0.80, buyMax: 2000, imported: true },
        jar: { name: { en: 'Glass jars', ar: 'مرطبانات زجاج' }, unit: 'pc', stock: 5000, arriving: 3000, price: 0.35, buyMax: 6000, imported: true },
        lid: { name: { en: 'Lids', ar: 'أغطية' }, unit: 'pc', stock: 6000, arriving: 3000, price: 0.05, buyMax: 10000, imported: true }
      },
      lines: {
        cheese: { name: { en: 'Cheese line', ar: 'خط الجبنة' }, hours: 150 },
        jar: { name: { en: 'Jar filling line', ar: 'خط تعبئة المرطبانات' }, hours: 110 }
      },
      labour: { regular: 2400, otMax: 400, otCost: 3.0 },
      power: { grid: 1400, baseLoad: 600, genMax: 2500, genCost: 0.42 },
      cash: { available: 30000, buffer: 8000 },
      logistics: { domesticCap: 32000, domesticCost: 0.04, exportCap: 10000, exportCost: 0.12 },
      storage: { coldCap: 20000 }
    };
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // ---------------------------------------------------------------------------------------
  // The model. One column per decision, one row per constraint, named so results can be read.
  // mode: 'balanced' | 'sales' | 'production' | 'finance'
  // ---------------------------------------------------------------------------------------
  function buildModel(d, mode) {
    mode = mode || 'balanced';
    var cols = [], c = [], rows = [], A = [], b = [], bins = [];
    var P = d.products, M = d.materials, CH = d.channels;
    function col(name, obj) { cols.push(name); c.push(obj || 0); return cols.length - 1; }
    function row(name, coef, rhs) { rows.push(name); A.push(coef); b.push(rhs); }
    var ix = { x: {}, s: {}, b: {}, inv: {}, short: {}, y: {} };
    var p, i, m, ch;

    var finance = mode === 'finance';
    var cashRoom = Math.max(0, d.cash.available - d.cash.buffer) * (finance ? 0.5 : 1);

    // Economic objective coefficients: price minus material cost (at buying price) minus logistics.
    for (i = 0; i < P.length; i++) {
      p = P[i];
      var matCost = 0;
      for (m in p.bom) if (M[m]) matCost += p.bom[m] * M[m].price;
      p._matCost = matCost;
      ix.x[p.id] = col('x:' + p.id, mode === 'production' ? 1 : -matCost);     // producing costs materials
      ix.inv[p.id] = col('inv:' + p.id, mode === 'production' ? 0 : -(p.hold || 0));
      ix.y[p.id] = col('y:' + p.id, mode === 'production' ? -3000 : 0);        // production-first hates changeovers
      bins.push(ix.y[p.id]);
      ix.s[p.id] = {}; ix.short[p.id] = {};
      for (var k = 0; k < CH.length; k++) {
        ch = CH[k];
        var cc = p.ch[ch] || { price: 0, demand: 0, min: 0 };
        if (mode === 'sales') cc = { price: cc.price, demand: cc.demand, min: cc.demand };   // sales promises everyone
        var logi = ch === 'export' ? d.logistics.exportCost : d.logistics.domesticCost;
        var gain = mode === 'sales' ? cc.price : mode === 'production' ? 0.001 * cc.price : (cc.price - logi);
        ix.s[p.id][ch] = col('s:' + p.id + ':' + ch, gain);
        // Missing a committed order hurts beyond the lost margin: lost goodwill, roughly half the price.
        ix.short[p.id][ch] = col('short:' + p.id + ':' + ch, -(mode === 'production' ? 0.0005 : 0.5) * cc.price);
      }
    }
    for (m in M) ix.b[m] = col('b:' + m, 0);          // buying is a cash event, not a profit event
    var OT = col('ot', mode === 'production' ? 0 : -d.labour.otCost);
    var GEN = col('gen', mode === 'production' ? 0 : -d.power.genCost);
    var N = cols.length;
    function z() { return new Float64Array(N); }

    // Material balance: use <= stock + arriving + buy.
    for (m in M) {
      var r = z();
      for (i = 0; i < P.length; i++) if (P[i].bom[m]) r[ix.x[P[i].id]] = P[i].bom[m];
      r[ix.b[m]] = -1;
      row('mat:' + m, r, M[m].stock + M[m].arriving);
      var r2 = z(); r2[ix.b[m]] = 1; row('buymax:' + m, r2, M[m].buyMax);
    }
    // Line hours, including changeover hours for every product that runs.
    for (var L in d.lines) {
      var rl = z();
      for (i = 0; i < P.length; i++) if (P[i].line === L) { rl[ix.x[P[i].id]] = P[i].hours / 1000; rl[ix.y[P[i].id]] = P[i].setup; }
      row('line:' + L, rl, d.lines[L].hours);
    }
    // Produce only if the product runs (y = 1). M is the most the line could make of it alone.
    for (i = 0; i < P.length; i++) {
      p = P[i];
      var cap = (d.lines[p.line] ? d.lines[p.line].hours : 0) * 1000 / Math.max(p.hours, 1e-6);
      var ry = z(); ry[ix.x[p.id]] = 1; ry[ix.y[p.id]] = -cap; row('run:' + p.id, ry, 0);
      var ry1 = z(); ry1[ix.y[p.id]] = 1; row('bin:' + p.id, ry1, 1);
    }
    // Labour: hours used <= regular + overtime; overtime capped. Finance-first forbids overtime.
    var rL = z();
    for (i = 0; i < P.length; i++) rL[ix.x[P[i].id]] = P[i].labour / 1000;
    rL[OT] = -1; row('labour', rL, d.labour.regular);
    var rOT = z(); rOT[OT] = 1; row('otmax', rOT, finance ? 0 : d.labour.otMax);
    // Power: kWh used + base load <= grid + generator. Finance-first forbids the generator.
    var rE = z();
    for (i = 0; i < P.length; i++) rE[ix.x[P[i].id]] = P[i].kwh / 1000;
    rE[GEN] = -1; row('power', rE, d.power.grid - d.power.baseLoad);
    var rG = z(); rG[GEN] = 1; row('genmax', rG, finance ? 0 : d.power.genMax);
    // Stock: inventory at week end = opening + produced - sold (two rows make an equality).
    for (i = 0; i < P.length; i++) {
      p = P[i];
      var re = z(), rf = z();
      re[ix.inv[p.id]] = -1; re[ix.x[p.id]] = 1; rf[ix.inv[p.id]] = 1; rf[ix.x[p.id]] = -1;
      for (var k2 = 0; k2 < CH.length; k2++) { re[ix.s[p.id][CH[k2]]] = -1; rf[ix.s[p.id][CH[k2]]] = 1; }
      row('stockA:' + p.id, re, -p.open); row('stockB:' + p.id, rf, p.open);
      for (k2 = 0; k2 < CH.length; k2++) {
        ch = CH[k2];
        var cc2 = p.ch[ch] || { demand: 0, min: 0 };
        if (mode === 'sales') cc2 = { demand: cc2.demand, min: cc2.demand };
        var rd = z(); rd[ix.s[p.id][ch]] = 1; row('demand:' + p.id + ':' + ch, rd, cc2.demand);
        var rm = z(); rm[ix.s[p.id][ch]] = -1; rm[ix.short[p.id][ch]] = -1; row('commit:' + p.id + ':' + ch, rm, -(cc2.min || 0));
      }
    }
    // Cold storage holds cheese inventory only.
    var rC = z();
    for (i = 0; i < P.length; i++) if (P[i].cold) rC[ix.inv[P[i].id]] = 1;
    row('cold', rC, d.storage.coldCap);
    // Trucks: domestic units and export units each have a ceiling.
    var rD = z(), rX = z();
    for (i = 0; i < P.length; i++) for (var k3 = 0; k3 < CH.length; k3++) {
      (CH[k3] === 'export' ? rX : rD)[ix.s[P[i].id][CH[k3]]] = 1;
    }
    row('trucks', rD, d.logistics.domesticCap); row('exportcap', rX, d.logistics.exportCap);
    // Cash: purchases + overtime + fuel + freight this week must fit in what is in the bank above the buffer.
    var rK = z();
    for (m in M) rK[ix.b[m]] = M[m].price;
    rK[OT] = d.labour.otCost; rK[GEN] = d.power.genCost;
    for (i = 0; i < P.length; i++) for (var k4 = 0; k4 < CH.length; k4++) {
      rK[ix.s[P[i].id][CH[k4]]] = CH[k4] === 'export' ? d.logistics.exportCost : d.logistics.domesticCost;
    }
    row('cash', rK, cashRoom);

    return { c: c, A: A, b: b, cols: cols, rows: rows, bins: bins, ix: ix, OT: OT, GEN: GEN, cashRoom: cashRoom };
  }

  // Turn a solution vector into the numbers a GM reads. Always evaluated at true economics,
  // whatever objective produced the plan: that is how department plans get compared honestly.
  function evaluate(d, model, x) {
    var P = d.products, M = d.materials, CH = d.channels, ix = model.ix;
    var out = { products: [], materials: [], revenue: 0, matCost: 0, purchases: 0, otHours: 0, otCost: 0,
      genKwh: 0, genCost: 0, logistics: 0, holding: 0, shortUnits: 0, commitUnits: 0, penalty: 0,
      units: 0, sold: 0, labourHours: 0, kwh: d.power.baseLoad, runs: 0, coldUsed: 0, domesticUnits: 0, exportUnits: 0, lines: {} };
    var i, m, k, ch, L;
    for (L in d.lines) out.lines[L] = { hours: 0, setup: 0, cap: d.lines[L].hours };
    for (i = 0; i < P.length; i++) {
      var p = P[i], xp = x[ix.x[p.id]], pr = { id: p.id, produce: xp, sell: {}, short: {}, inv: x[ix.inv[p.id]], runs: x[ix.y[p.id]] > 0.5, soldTotal: 0, revenue: 0, demandTotal: 0, minTotal: 0, shortTotal: 0 };
      out.units += xp; out.matCost += xp * p._matCost; out.labourHours += xp * p.labour / 1000; out.kwh += xp * p.kwh / 1000;
      if (pr.runs) { out.runs++; out.lines[p.line].setup += p.setup; }
      out.lines[p.line].hours += xp * p.hours / 1000;
      out.holding += pr.inv * (p.hold || 0);
      if (p.cold) out.coldUsed += pr.inv;
      for (k = 0; k < CH.length; k++) {
        ch = CH[k];
        var cc = p.ch[ch] || { price: 0, demand: 0, min: 0 };
        var s = x[ix.s[p.id][ch]], sh = Math.max(0, (cc.min || 0) - s);   // promises judged against the real commitments
        pr.sell[ch] = s; pr.short[ch] = sh; pr.soldTotal += s; pr.revenue += s * cc.price; pr.demandTotal += cc.demand; pr.minTotal += cc.min || 0; pr.shortTotal += sh;
        out.revenue += s * cc.price; out.sold += s; out.shortUnits += sh; out.commitUnits += cc.min || 0; out.penalty += sh * 0.5 * cc.price;
        if (ch === 'export') { out.exportUnits += s; out.logistics += s * d.logistics.exportCost; } else { out.domesticUnits += s; out.logistics += s * d.logistics.domesticCost; }
      }
      out.products.push(pr);
    }
    for (m in M) {
      var use = 0;
      for (i = 0; i < P.length; i++) if (P[i].bom[m]) use += P[i].bom[m] * x[ix.x[P[i].id]];
      var buy = x[ix.b[m]];
      out.purchases += buy * M[m].price;
      out.materials.push({ id: m, use: use, buy: buy, have: M[m].stock + M[m].arriving, left: M[m].stock + M[m].arriving + buy - use, spend: buy * M[m].price });
    }
    out.otHours = x[model.OT]; out.otCost = out.otHours * d.labour.otCost;
    out.genKwh = x[model.GEN]; out.genCost = out.genKwh * d.power.genCost;
    out.profit = out.revenue - out.matCost - out.otCost - out.genCost - out.logistics - out.holding;
    out.score = out.profit - out.penalty;   // what the balanced plan actually maximises
    out.cashOut = out.purchases + out.otCost + out.genCost + out.logistics;
    out.cashLeft = d.cash.available - out.cashOut;
    out.service = out.commitUnits > 0 ? 1 - out.shortUnits / out.commitUnits : 1;
    out.fill = out.sold / Math.max(1, sum(P, function (p) { return sum(CH, function (ch) { return (p.ch[ch] || { demand: 0 }).demand; }); }));
    out.labourUse = (out.labourHours) / Math.max(1, d.labour.regular);
    out.gridKwh = Math.min(out.kwh, d.power.grid);
    return out;
  }
  function sum(arr, f) { var t = 0; for (var i = 0; i < arr.length; i++) t += f(arr[i]); return t; }

  function solve(d, mode) {
    var model = buildModel(d, mode);
    var r = solveMILP(model.c, model.A, model.b, model.bins);
    if (r.status !== 'optimal') return { status: r.status, mode: mode || 'balanced' };
    var ev = evaluate(d, model, r.x);
    ev.status = 'optimal'; ev.mode = mode || 'balanced'; ev.objective = r.z; ev.x = r.x; ev.model = model;
    return ev;
  }

  // ---------------------------------------------------------------------------------------
  // Bottlenecks: relax each resource by 10% and see what the week's profit does.
  // "value" is profit gained per extra unit of the resource; "tight" means it is binding.
  // ---------------------------------------------------------------------------------------
  function bottlenecks(d, base) {
    base = base || solve(d, 'balanced');
    var list = [], L, m;
    function test(key, kind, unit, apply) {
      var d2 = clone(d), delta = apply(d2);
      if (!(delta > 0)) return;
      var r = solve(d2, 'balanced');
      if (r.status !== 'optimal') return;
      var gain = r.profit - base.profit;
      list.push({ key: key, kind: kind, unit: unit, delta: delta, gain: gain, value: gain / delta, tight: gain > 1e-3 });
    }
    for (L in d.lines) test(L, 'line', 'h', function (d2) { var dl = Math.max(1, d2.lines[L].hours * 0.1); d2.lines[L].hours += dl; return dl; });
    test('labour', 'labour', 'h', function (d2) { var dl = Math.max(1, d2.labour.regular * 0.1); d2.labour.regular += dl; return dl; });
    test('power', 'power', 'kWh', function (d2) { var dl = Math.max(1, d2.power.grid * 0.1); d2.power.grid += dl; return dl; });
    test('cash', 'cash', d.currency, function (d2) { var dl = Math.max(1, d2.cash.available * 0.1); d2.cash.available += dl; return dl; });
    test('trucks', 'logistics', 'pc', function (d2) { var dl = Math.max(1, d2.logistics.domesticCap * 0.1); d2.logistics.domesticCap += dl; return dl; });
    test('exportcap', 'logistics', 'pc', function (d2) { var dl = Math.max(1, d2.logistics.exportCap * 0.1); d2.logistics.exportCap += dl; return dl; });
    test('cold', 'storage', 'pc', function (d2) { var dl = Math.max(1, d2.storage.coldCap * 0.1); d2.storage.coldCap += dl; return dl; });
    for (m in d.materials) test(m, 'material', d.materials[m].unit, function (d2) {
      var M = d2.materials[m], dl = Math.max(1, (M.stock + M.arriving + M.buyMax) * 0.1); M.buyMax += dl; return dl;
    });
    test('demand', 'market', 'pc', function (d2) {
      var dl = 0;
      d2.products.forEach(function (p) { d2.channels.forEach(function (ch) { if (p.ch[ch]) { var inc = p.ch[ch].demand * 0.1; p.ch[ch].demand += inc; dl += inc; } }); });
      return dl;
    });
    list.sort(function (a, b) { return b.gain - a.gain; });
    return list;
  }

  // Each department's instinct, run as the plan, then judged by the same economics.
  function departmentPlans(d) {
    return { balanced: solve(d, 'balanced'), sales: solve(d, 'sales'), production: solve(d, 'production'), finance: solve(d, 'finance') };
  }

  // What-if scenarios. Each returns the change it made, applied to a copy of the data.
  var SCENARIOS = {
    powercut: function (d) { d.power.grid *= 0.5; },
    devalue: function (d) {
      // Prices are in hard currency. A 20% fall in the pound shows up as lower domestic prices and
      // cheaper local inputs; exports and imported inputs do not move.
      d.products.forEach(function (p) { ['retail', 'wholesale'].forEach(function (ch) { if (p.ch[ch]) p.ch[ch].price /= 1.2; }); });
      for (var m in d.materials) if (!d.materials[m].imported) d.materials[m].price /= 1.2;
    },
    shiplate: function (d) { for (var m in d.materials) if (d.materials[m].imported) d.materials[m].arriving = 0; },
    bigexport: function (d) { d.products.forEach(function (p) { if (p.ch.export) { p.ch.export.demand *= 2; p.ch.export.min = Math.round(p.ch.export.demand * 0.5); } }); },
    truckdown: function (d) { d.logistics.domesticCap *= 0.7; },
    latepayer: function (d) { d.cash.available *= 0.7; }
  };
  function applyScenarios(d, keys) {
    var d2 = clone(d);
    keys.forEach(function (k) { if (SCENARIOS[k]) SCENARIOS[k](d2); });
    return d2;
  }

  var api = { simplex: simplex, solveMILP: solveMILP, sampleData: sampleData, buildModel: buildModel, evaluate: evaluate,
    solve: solve, bottlenecks: bottlenecks, departmentPlans: departmentPlans, SCENARIOS: SCENARIOS, applyScenarios: applyScenarios, clone: clone, CHANNELS: CHANNELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SkyEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
