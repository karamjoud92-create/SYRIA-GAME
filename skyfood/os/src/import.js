// Sky Control Room: turning what a department hands in (a pasted sheet, a CSV, an Excel file, a photo read by
// Claude) into rows the schema understands. No DOM. Needs SCHEMA.
(function (root) {
  'use strict';
  var S = root.SCHEMA || (typeof require === 'function' ? require('./schema.js') : null);
  var norm = S.norm;

  // ------------------------------------------------------------------ text to grid
  function detectDelimiter(text) {
    var first = text.split(/\r?\n/).filter(function (l) { return l.trim(); }).slice(0, 5).join('\n');
    var cands = ['\t', ';', ',', '|'], best = ',', bestN = -1;
    cands.forEach(function (d) { var n = first.split(d).length; if (n > bestN) { bestN = n; best = d; } });
    return best;
  }
  function parseDelimited(text, delim) {
    delim = delim || detectDelimiter(text);
    var rows = [], row = [], cell = '', inQ = false, i, ch;
    text = String(text || '').replace(/^﻿/, '');
    for (i = 0; i < text.length; i++) {
      ch = text[i];
      if (inQ) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; } else cell += ch; continue; }
      if (ch === '"') { inQ = true; continue; }
      if (ch === delim) { row.push(cell); cell = ''; continue; }
      if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; continue; }
      cell += ch;
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); }).map(function (r) { return r.map(function (c) { return String(c).trim(); }); });
  }
  // The header row is the first row with at least two text cells that match something.
  function gridToTable(grid) {
    if (!grid.length) return { headers: [], rows: [] };
    var hi = 0;
    for (var i = 0; i < Math.min(5, grid.length); i++) { var texts = grid[i].filter(function (c) { return c && isNaN(parseFloat(c)); }).length; if (texts >= 2) { hi = i; break; } }
    var headers = grid[hi].map(function (h) { return String(h).trim(); });
    var rows = grid.slice(hi + 1).map(function (r) { var o = {}; headers.forEach(function (h, k) { if (h) o[h] = r[k] === undefined ? '' : r[k]; }); return o; });
    return { headers: headers.filter(Boolean), rows: rows };
  }

  // ------------------------------------------------------------------ header matching
  function scoreHeader(header, field, lang) {
    var h = norm(header); if (!h) return 0;
    var cands = [field.id, field.label.en, field.label.ar].concat(field.syn || []).map(norm);
    var best = 0;
    cands.forEach(function (c) {
      if (!c) return;
      if (c === h) best = Math.max(best, 1);
      else if (h.indexOf(c) >= 0 || c.indexOf(h) >= 0) best = Math.max(best, 0.7 * Math.min(c.length, h.length) / Math.max(c.length, h.length) + 0.2);
      else { var hw = h.split(' '), cw = c.split(' '), hit = 0; cw.forEach(function (w) { if (w.length > 2 && hw.indexOf(w) >= 0) hit++; }); if (hit) best = Math.max(best, 0.5 * hit / cw.length); }
    });
    return best;
  }
  // Returns { map: {header: fieldId}, confidence, missing: [required field ids] }
  function matchHeaders(headers, dataset) {
    var pairs = [];
    headers.forEach(function (h) { dataset.fields.forEach(function (f) { var sc = scoreHeader(h, f); if (sc >= 0.45) pairs.push({ h: h, f: f.id, sc: sc }); }); });
    pairs.sort(function (a, b) { return b.sc - a.sc; });
    var map = {}, usedF = {}, usedH = {};
    pairs.forEach(function (p) { if (usedF[p.f] || usedH[p.h]) return; map[p.h] = p.f; usedF[p.f] = true; usedH[p.h] = true; });
    var required = dataset.fields.filter(function (f) { return f.req; }).map(function (f) { return f.id; });
    var missing = required.filter(function (f) { return !usedF[f]; });
    var confidence = required.length ? (required.length - missing.length) / required.length : 1;
    return { map: map, confidence: confidence, missing: missing };
  }

  // ------------------------------------------------------------------ rows to typed, resolved rows
  // Returns { rows:[typed], issues:[{row, field, kind, text}], created:[{type,id,text}] }. Mutates D only to create refs when allowed.
  function convertRows(D, dataset, rawRows, map, opts) {
    opts = opts || {};
    var out = [], issues = [], created = [];
    var fieldsById = {}; dataset.fields.forEach(function (f) { fieldsById[f.id] = f; });
    rawRows.forEach(function (raw, ri) {
      var row = {}, any = false;
      for (var h in map) {
        var f = fieldsById[map[h]]; if (!f) continue;
        var v = raw[h]; if (v === undefined || v === null || String(v).trim() === '') continue;
        any = true;
        if (f.type === 'num') row[f.id] = S.num(v);
        else if (f.type === 'pct') { var n = S.num(v); row[f.id] = n > 1 ? n / 100 : n; }
        else if (f.type === 'bool') row[f.id] = S.bool(v);
        else if (f.type === 'list') row[f.id] = String(v).split(/[,;،\s]+/).filter(Boolean);
        else if (f.type === 'ref') {
          var res = S.resolve(D, f.ref, v, opts.create !== false);
          if (!res) { issues.push({ row: ri, field: f.id, kind: 'unknown', text: String(v) }); continue; }
          if (res.created) created.push({ type: f.ref, id: res.id, text: String(v) });
          row[f.id] = res.id;
        } else row[f.id] = String(v);
      }
      if (!any) return;
      dataset.fields.forEach(function (f) { if (f.req && (row[f.id] === undefined || row[f.id] === '')) issues.push({ row: ri, field: f.id, kind: 'missing' }); });
      out.push(row);
    });
    return { rows: out, issues: issues, created: created };
  }

  // Singles may arrive as one row with headers, or as two columns: name | value.
  function singleFromGrid(grid, dataset) {
    var t = gridToTable(grid);
    var m = matchHeaders(t.headers, dataset);
    if (m.confidence >= 0.5 && t.rows.length) return { map: m.map, rows: [t.rows[0]], headers: t.headers };
    // name | value pairs
    var row = {}, map = {}, headers = [];
    grid.forEach(function (r) { if (r.length < 2) return; var name = r[0], val = r[r.length - 1]; var best = null, bs = 0; dataset.fields.forEach(function (f) { var sc = scoreHeader(name, f); if (sc > bs) { bs = sc; best = f; } }); if (best && bs >= 0.45) { row[best.id] = val; map[best.id] = best.id; headers.push(best.id); } });
    return { map: map, rows: [row], headers: headers };
  }

  // ------------------------------------------------------------------ templates
  function template(D, dataset, lang, withRows) {
    var heads = dataset.fields.map(function (f) { return f.label[lang] || f.label.en; });
    var lines = [heads.join('\t')];
    var rows = withRows === false ? [] : dataset.extract(D);
    rows.slice(0, withRows === true ? rows.length : 400).forEach(function (r) {
      lines.push(dataset.fields.map(function (f) {
        var v = r[f.id];
        if (f.type === 'ref') { var o = refName(D, f.ref, v, lang); return o; }
        if (f.type === 'pct') return Math.round((v || 0) * 100);
        if (f.type === 'bool') return v ? (lang === 'ar' ? 'نعم' : 'yes') : (lang === 'ar' ? 'لا' : 'no');
        if (f.type === 'list') return (v || []).join(', ');
        return v === undefined || v === null ? '' : v;
      }).join('\t'));
    });
    return lines.join('\n');
  }
  function refName(D, type, id, lang) {
    var o = type === 'product' ? S.byId(D.products, id) : type === 'region' ? S.byId(D.regions, id) : type === 'material' ? D.materials[id] : type === 'line' ? D.lines[id] : D.trucks[id];
    return o ? S.nm(o.name, lang) : (id || '');
  }
  function toCSV(tsv) { return tsv.split('\n').map(function (l) { return l.split('\t').map(function (c) { return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n'); }

  // ------------------------------------------------------------------ the prompt that asks Claude to read a sheet or a photo
  function claudePrompt(dataset, lang, D) {
    var fields = dataset.fields.map(function (f) { return '  - ' + f.id + ' (' + f.label.en + ' / ' + f.label.ar + '): ' + (f.type === 'ref' ? 'name of a ' + f.ref : f.type === 'pct' ? 'percent 0-100' : f.type === 'bool' ? 'yes or no' : f.type) + (f.req ? ', required' : ''); }).join('\n');
    var known = '';
    if (dataset.fields.some(function (f) { return f.ref === 'product'; })) known += 'Known products: ' + D.products.map(function (p) { return p.name.en + ' / ' + p.name.ar; }).join('; ') + '\n';
    if (dataset.fields.some(function (f) { return f.ref === 'region'; })) known += 'Known regions: ' + D.regions.map(function (r) { return r.name.en + ' / ' + r.name.ar; }).join('; ') + '\n';
    if (dataset.fields.some(function (f) { return f.ref === 'material'; })) known += 'Known materials: ' + Object.keys(D.materials).map(function (k) { return D.materials[k].name.en + ' / ' + D.materials[k].name.ar; }).join('; ') + '\n';
    return 'You are reading a document handed in by the ' + dataset.dept + ' department of a food company. Extract the table "' + dataset.name.en + '" from it.\n' +
      'Return ONLY a JSON array of row objects, no prose. Each row has these keys:\n' + fields + '\n' + known +
      'Rules: numbers as numbers (no units, no thousands separators; Arabic digits converted); use the known names where the document clearly means one of them, otherwise copy the name as written; ' +
      'leave a key out when the document does not give it; never invent values. If the document holds nothing of the kind, return [].\n';
  }

  var api = { detectDelimiter: detectDelimiter, parseDelimited: parseDelimited, gridToTable: gridToTable, matchHeaders: matchHeaders, scoreHeader: scoreHeader, convertRows: convertRows, singleFromGrid: singleFromGrid, template: template, toCSV: toCSV, claudePrompt: claudePrompt, refName: refName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.IMPORT = api;
})(typeof self !== 'undefined' ? self : (typeof window !== 'undefined' ? window : globalThis));
