// Sky Control Room: the solver as a background worker. The build embeds lp.js, schema.js and model.js before this.
// Messages in: { id, op: 'plan' | 'insights' | 'scenario' | 'departments', D, keys, budget }
// Messages out: { id, progress: {...} } while working, then { id, done: true, result }.
(function (root) {
  'use strict';
  var MODEL = root.MODEL, SCHEMA = root.SCHEMA;
  function strip(r) { if (r && r.x) { delete r.x; delete r.model; delete r.duals; } return r; }
  function handle(msg, post) {
    var D = SCHEMA.sanitize(msg.D), id = msg.id;
    try {
      if (msg.op === 'plan') {
        var rel = MODEL.solve(D, 'balanced', { relaxed: true });
        post({ id: id, progress: { stage: 'relaxed', relaxed: strip(rel) } });
        var plan = MODEL.solve(D, 'balanced', { budget: msg.budget || 90, onProgress: function (p) { post({ id: id, progress: { stage: p.stage, lps: p.lps } }); } });
        post({ id: id, done: true, result: { plan: strip(plan), relaxed: strip(rel) } });
      } else if (msg.op === 'insights') {
        var bn = MODEL.bottlenecks(D);
        post({ id: id, progress: { stage: 'bottlenecks', bn: bn } });
        var base = msg.base || MODEL.solve(D, 'balanced', { relaxed: true });
        var cards = MODEL.decisionDeck(D, base, bn, { max: 4 });
        post({ id: id, progress: { stage: 'cards', cards: cards } });
        var dp = MODEL.departmentPlans(D, msg.budget || 50, msg.base || null);
        for (var k in dp) strip(dp[k]);
        post({ id: id, done: true, result: { bn: bn, cards: cards, dp: dp } });
      } else if (msg.op === 'scenario') {
        var D2 = MODEL.applyScenarios(D, msg.keys || []);
        var sc = MODEL.solve(D2, 'balanced', { budget: msg.budget || 60 });
        var sbn = sc.status === 'optimal' ? MODEL.bottlenecks(D2, { confirm: 1 }) : [];
        post({ id: id, done: true, result: { scen: strip(sc), scenBn: sbn } });
      } else post({ id: id, done: true, result: null });
    } catch (e) { post({ id: id, done: true, error: String(e && e.message || e) }); }
  }
  root.SKY_HANDLE = handle;
  if (typeof importScripts === 'function' || (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope)) {
    root.onmessage = function (ev) { handle(ev.data, function (m) { root.postMessage(m); }); };
  }
})(typeof self !== 'undefined' ? self : (typeof window !== 'undefined' ? window : globalThis));
