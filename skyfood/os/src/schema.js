// Sky Control Room: what the company is made of, who hands in what, and an example company.
// No DOM. Shared by the page, the worker, the importer and the tests.
(function (root) {
  'use strict';

  // ------------------------------------------------------------------ text normalisation (for matching names and headers)
  function norm(s) {
    s = String(s == null ? '' : s).toLowerCase().trim();
    s = s.replace(/[ً-ْـ]/g, '');                 // tashkeel, tatweel
    s = s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
    s = s.replace(/^(ال)/, '').replace(/\s+(ال)/g, ' ');
    s = s.replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
    return s;
  }
  function bool(v) {
    if (typeof v === 'boolean') return v;
    var s = norm(v);
    return ['1', 'true', 'yes', 'y', 'x', 'نعم', 'اي', 'ايه', 'صح', 'مبرد', 'مبرده', 'cold', 'refrigerated', 'reefer', 'مستورد', 'imported', 'بارد'].indexOf(s) >= 0;
  }
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var s = String(v == null ? '' : v).trim();
    s = s.replace(/[٠-٩]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) - 1632 + 48); });   // Arabic-Indic digits
    s = s.replace(/[٬,\s]/g, '').replace(/٫/g, '.').replace(/[^0-9.\-]/g, '');
    var n = parseFloat(s); return isFinite(n) ? n : 0;
  }

  // ------------------------------------------------------------------ departments
  var DEPTS = [
    { id: 'gm', name: { en: 'General manager', ar: 'المدير العام' }, datasets: [] },
    { id: 'sales', name: { en: 'Sales', ar: 'المبيعات' }, datasets: ['orders', 'terms'],
      why: { en: 'The plan can only serve orders it knows about. Promises you have already made are protected first.', ar: 'الخطة لا تخدم إلا الطلبات التي تعرفها. الوعود التي قطعتموها تُحمى أولاً.' } },
    { id: 'production', name: { en: 'Production', ar: 'الإنتاج' }, datasets: ['lines', 'products'],
      why: { en: 'Line hours and product speeds decide how much the plant can make this week.', ar: 'ساعات الخطوط وسرعة كل منتج تحدد كم يستطيع المعمل أن ينتج هذا الأسبوع.' } },
    { id: 'stores', name: { en: 'Stores and purchasing', ar: 'المستودع والمشتريات' }, datasets: ['materials', 'recipes', 'boughtin'],
      why: { en: 'What is on the shelf, what is arriving and what suppliers can deliver sets the ceiling on production.', ar: 'ما على الرف وما هو وارد وما يستطيع الموردون تسليمه يضع سقف الإنتاج.' } },
    { id: 'fleet', name: { en: 'Fleet', ar: 'الأسطول' }, datasets: ['trucks', 'roads', 'ops'],
      why: { en: 'Trucks, hours and road times decide what can reach each region, and at what cost.', ar: 'الشاحنات والساعات وأوقات الطرق تحدد ما يمكن أن يصل إلى كل منطقة وبأي كلفة.' } },
    { id: 'finance', name: { en: 'Finance', ar: 'المالية' }, datasets: ['money', 'credit'],
      why: { en: 'Cash in hand pays for materials, fuel and overtime. Credit lines decide who may buy now and pay later.', ar: 'النقد المتاح يدفع ثمن المواد والوقود والإضافي. سقوف الدين تحدد من يشتري الآن ويدفع لاحقاً.' } },
    { id: 'hr', name: { en: 'People', ar: 'الموارد البشرية' }, datasets: ['people'],
      why: { en: 'Working hours and overtime limits cap what the plant can do beyond the machines.', ar: 'ساعات العمل وحدود الإضافي تقيّد ما يستطيع المعمل فعله فوق الآلات.' } },
    { id: 'utilities', name: { en: 'Power and storage', ar: 'الطاقة والتخزين' }, datasets: ['power', 'storage'],
      why: { en: 'Grid hours and generator capacity decide whether the lines can run; the cold room decides how much cheese can wait.', ar: 'ساعات الشبكة وسعة المولدة تحددان إن كانت الخطوط ستعمل؛ البراد يحدد كم من الجبنة يمكن أن ينتظر.' } }
  ];

  // ------------------------------------------------------------------ helpers shared by datasets
  function nm(o, lang) { return o ? (o[lang] || o.en || o.ar || '') : ''; }
  function byId(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
  function slug(s) { var n = norm(s).replace(/\s+/g, '_'); return n || ('x' + Date.now().toString(36)); }
  function nameObj(text) { return /[؀-ۿ]/.test(text) ? { en: text, ar: text } : { en: text, ar: text }; }

  // Resolve a name typed in a sheet to an existing product/region/material/line; create it when asked.
  function resolve(D, type, text, create) {
    var key = norm(text); if (!key) return null;
    var list = type === 'product' ? D.products : type === 'region' ? D.regions : type === 'material' ? Object.keys(D.materials).map(function (k) { return { id: k, name: D.materials[k].name }; }) : type === 'line' ? Object.keys(D.lines).map(function (k) { return { id: k, name: D.lines[k].name }; }) : Object.keys(D.trucks).map(function (k) { return { id: k, name: D.trucks[k].name }; });
    var i, it, best = null, bestScore = 0;
    for (i = 0; i < list.length; i++) {
      it = list[i];
      var cands = [it.id, it.name && it.name.en, it.name && it.name.ar].filter(Boolean).map(norm);
      var score = 0;
      for (var k = 0; k < cands.length; k++) {
        if (cands[k] === key) { score = 3; break; }
        if (cands[k].indexOf(key) === 0 || key.indexOf(cands[k]) === 0) score = Math.max(score, 2);
        else if (cands[k].indexOf(key) >= 0 || key.indexOf(cands[k]) >= 0) score = Math.max(score, 1);
      }
      if (score > bestScore) { bestScore = score; best = it; }
    }
    if (best) return { id: best.id, created: false };
    if (!create) return null;
    var id = slug(text), base;
    if (type === 'product') { base = { id: id, name: nameObj(text), line: null, cold: false, upc: 12, kg: 8, hours: 5, labour: 50, kwh: 30, setup: 1, open: 0, hold: 0.3, bom: {}, buyCost: 0, buyMax: 0 }; while (byId(D.products, base.id)) base.id += '_'; D.products.push(base); }
    else if (type === 'region') { base = { id: id, name: nameObj(text), govs: [], hours: 4, km: 150, fees: 0, cashShare: 0.5, creditLimit: 0, closed: false, d: {} }; while (byId(D.regions, base.id)) base.id += '_'; D.regions.push(base); }
    else if (type === 'material') { while (D.materials[id]) id += '_'; D.materials[id] = { name: nameObj(text), unit: 'kg', stock: 0, arriving: 0, price: 1, buyMax: 0, imported: false }; }
    else if (type === 'line') { while (D.lines[id]) id += '_'; D.lines[id] = { name: nameObj(text), hours: 100 }; }
    else { while (D.trucks[id]) id += '_'; D.trucks[id] = { name: nameObj(text), cold: false, count: 1, capKg: 4000, hoursEach: 50, fuelLkm: 0.18, wearKm: 0.06 }; }
    return { id: id, created: true };
  }

  // Field: { id, label:{en,ar}, type: num|pct|bool|text|list|ref, ref?: product|region|material|line|truck, syn:[...], req?, dec? }
  function F(id, en, ar, type, syn, extra) { var f = { id: id, label: { en: en, ar: ar }, type: type, syn: syn || [] }; if (extra) for (var k in extra) f[k] = extra[k]; return f; }

  var DATASETS = {
    orders: {
      kind: 'table', dept: 'sales', name: { en: 'Orders', ar: 'الطلبات' },
      why: { en: 'One row per region and product: how many cases they will take this week, at what price, and how many you have already promised. A product not listed for a region counts as zero.', ar: 'سطر لكل منطقة ومنتج: كم كرتونة سيأخذون هذا الأسبوع، بأي سعر، وكم وعدتم به مسبقاً. المنتج غير المذكور لمنطقة يُعدّ صفراً.' },
      fields: [F('region', 'Region', 'المنطقة', 'ref', ['area', 'city', 'customer', 'zone', 'منطقه', 'مدينه', 'زبون', 'محافظه'], { ref: 'region', req: true }),
        F('product', 'Product', 'المنتج', 'ref', ['item', 'sku', 'goods', 'صنف', 'ماده', 'بضاعه'], { ref: 'product', req: true }),
        F('price', 'Price per case', 'السعر / كرتونة', 'num', ['unit price', 'case price', 'سعر', 'سعر الكرتونه'], { req: true, dec: 2 }),
        F('demand', 'Cases wanted', 'الكراتين المطلوبة', 'num', ['qty', 'quantity', 'order', 'cases', 'demand', 'كميه', 'طلب', 'كراتين', 'عدد'], { req: true }),
        F('min', 'Already promised', 'موعود به', 'num', ['committed', 'promised', 'firm', 'confirmed', 'minimum', 'ملتزم', 'مؤكد', 'وعد', 'حد ادنى'])],
      extract: function (D) { var rows = []; D.regions.forEach(function (r) { D.products.forEach(function (p) { var c = r.d[p.id]; if (c && (c.demand > 0 || c.min > 0)) rows.push({ region: r.id, product: p.id, price: c.price, demand: c.demand, min: c.min || 0 }); }); }); return rows; },
      apply: function (D, rows) {
        var touched = {};
        rows.forEach(function (row) { touched[row.region] = true; });
        D.regions.forEach(function (r) { if (touched[r.id]) for (var p in r.d) { r.d[p].demand = 0; r.d[p].min = 0; } });
        rows.forEach(function (row) {
          var r = byId(D.regions, row.region); if (!r) return;
          var prev = r.d[row.product] || {};
          r.d[row.product] = { price: row.price > 0 ? row.price : (prev.price || 0), demand: Math.max(0, row.demand || 0), min: Math.min(Math.max(0, row.min || 0), Math.max(0, row.demand || 0)) };
        });
      }
    },
    terms: {
      kind: 'table', dept: 'sales', name: { en: 'Payment terms', ar: 'شروط الدفع' },
      why: { en: 'For each region, the share of sales paid on delivery. The rest is credit, and credit needs a line from Finance.', ar: 'لكل منطقة، نسبة المبيعات المدفوعة عند التسليم. الباقي دين، والدين يحتاج سقفاً من المالية.' },
      fields: [F('region', 'Region', 'المنطقة', 'ref', ['area', 'city', 'منطقه'], { ref: 'region', req: true }),
        F('cashShare', 'Paid on delivery (%)', 'يُدفع عند التسليم (%)', 'pct', ['cash', 'cod', 'cash share', 'paid now', 'نقدا', 'نقدي', 'كاش', 'عند التسليم'], { req: true })],
      extract: function (D) { return D.regions.map(function (r) { return { region: r.id, cashShare: r.cashShare }; }); },
      apply: function (D, rows) { rows.forEach(function (row) { var r = byId(D.regions, row.region); if (r) r.cashShare = Math.min(1, Math.max(0, row.cashShare)); }); }
    },
    lines: {
      kind: 'table', dept: 'production', name: { en: 'Lines', ar: 'الخطوط' },
      why: { en: 'Hours each line can run this week, after planned maintenance.', ar: 'الساعات التي يستطيع كل خط أن يعمل فيها هذا الأسبوع، بعد الصيانة المخططة.' },
      fields: [F('line', 'Line', 'الخط', 'ref', ['machine', 'خط', 'ماكينه'], { ref: 'line', req: true }),
        F('hours', 'Hours available', 'الساعات المتاحة', 'num', ['available hours', 'capacity', 'ساعات', 'ساعات متاحه'], { req: true })],
      extract: function (D) { return Object.keys(D.lines).map(function (k) { return { line: k, hours: D.lines[k].hours }; }); },
      apply: function (D, rows) { rows.forEach(function (row) { if (D.lines[row.line]) D.lines[row.line].hours = Math.max(0, row.hours); }); }
    },
    products: {
      kind: 'table', dept: 'production', name: { en: 'Products and speeds', ar: 'المنتجات وسرعاتها' },
      why: { en: 'For each product the plant makes: which line, units per case, kg per case, hours, labour hours and kWh per 1000 units, changeover time, and cases in the finished-goods store at the start of the week.', ar: 'لكل منتج يصنعه المعمل: أي خط، عدد الوحدات في الكرتونة، وزنها، ساعات الماكينة وساعات العمل والكهرباء لكل 1000 وحدة، وقت التبديل، وعدد الكراتين في مستودع الجاهز أول الأسبوع.' },
      fields: [F('product', 'Product', 'المنتج', 'ref', ['item', 'sku', 'صنف'], { ref: 'product', req: true }),
        F('line', 'Line', 'الخط', 'ref', ['machine', 'خط'], { ref: 'line' }),
        F('upc', 'Units per case', 'وحدات / كرتونة', 'num', ['units', 'pack', 'per case', 'pcs', 'عدد في الكرتونه', 'وحدات', 'قطع']),
        F('kg', 'kg per case', 'كغ / كرتونة', 'num', ['weight', 'kg', 'وزن', 'كيلو'], { dec: 1 }),
        F('hours', 'Machine hours per 1000', 'ساعات ماكينة / 1000', 'num', ['machine hours', 'hours per 1000', 'ساعات', 'ساعات ماكينه'], { dec: 1 }),
        F('labour', 'Labour hours per 1000', 'ساعات عمل / 1000', 'num', ['labor', 'labour', 'man hours', 'ساعات عمل', 'عماله'], { dec: 1 }),
        F('kwh', 'kWh per 1000', 'كيلوواط ساعي / 1000', 'num', ['power', 'electricity', 'kwh', 'كهرباء', 'طاقه'], { dec: 1 }),
        F('setup', 'Changeover hours', 'ساعات التبديل', 'num', ['changeover', 'setup', 'تبديل', 'تجهيز', 'تحضير'], { dec: 1 }),
        F('open', 'Cases in store now', 'كراتين في المستودع الآن', 'num', ['opening stock', 'stock', 'on hand', 'inventory', 'مخزون', 'رصيد', 'موجود']),
        F('cold', 'Needs cold room', 'يحتاج براد', 'bool', ['refrigerated', 'chilled', 'cold', 'براد', 'مبرد', 'تبريد'])],
      extract: function (D) { return D.products.filter(function (p) { return p.line; }).map(function (p) { return { product: p.id, line: p.line, upc: p.upc, kg: p.kg, hours: p.hours, labour: p.labour, kwh: p.kwh, setup: p.setup, open: p.open, cold: p.cold }; }); },
      apply: function (D, rows) {
        rows.forEach(function (row) {
          var p = byId(D.products, row.product); if (!p) return;
          if (row.line) p.line = row.line; else if (!p.line) p.line = Object.keys(D.lines)[0] || null;
          ['upc', 'kg', 'hours', 'labour', 'kwh', 'setup', 'open'].forEach(function (k) { if (row[k] !== undefined && row[k] !== null && row[k] !== '') p[k] = Math.max(0, num(row[k])); });
          if (row.cold !== undefined && row.cold !== null && row.cold !== '') p.cold = bool(row.cold);
          if (!(p.upc > 0)) p.upc = 1;
        });
      }
    },
    materials: {
      kind: 'table', dept: 'stores', name: { en: 'Materials', ar: 'المواد' },
      why: { en: 'Every raw material and packaging item: what is in stock, what arrives this week, the price, how much the supplier could deliver this week, and whether it is imported.', ar: 'كل مادة أولية ومادة تغليف: ما في المخزن، ما يصل هذا الأسبوع، السعر، كم يستطيع المورد تسليمه هذا الأسبوع، وهل هي مستوردة.' },
      fields: [F('material', 'Material', 'المادة', 'ref', ['item', 'raw material', 'ماده', 'صنف', 'ماده اوليه'], { ref: 'material', req: true }),
        F('unit', 'Unit', 'الوحدة', 'text', ['uom', 'وحده', 'وحده القياس']),
        F('stock', 'In stock', 'في المخزن', 'num', ['on hand', 'inventory', 'qty', 'balance', 'مخزون', 'رصيد', 'موجود', 'كميه'], { req: true }),
        F('arriving', 'Arriving this week', 'وارد هذا الأسبوع', 'num', ['incoming', 'arriving', 'in transit', 'وارد', 'قادم', 'بالطريق']),
        F('price', 'Price per unit', 'سعر الوحدة', 'num', ['cost', 'unit price', 'سعر', 'كلفه'], { dec: 2 }),
        F('buyMax', 'Supplier can deliver', 'يستطيع المورد تسليم', 'num', ['supplier max', 'available from supplier', 'max order', 'can buy', 'مورد', 'متاح للشراء', 'حد الشراء']),
        F('imported', 'Imported', 'مستورد', 'bool', ['import', 'foreign', 'مستورد', 'خارجي'])],
      extract: function (D) { return Object.keys(D.materials).map(function (k) { var m = D.materials[k]; return { material: k, unit: m.unit, stock: m.stock, arriving: m.arriving, price: m.price, buyMax: m.buyMax, imported: m.imported }; }); },
      apply: function (D, rows) {
        rows.forEach(function (row) {
          var m = D.materials[row.material]; if (!m) return;
          if (row.unit) m.unit = String(row.unit);
          ['stock', 'arriving', 'price', 'buyMax'].forEach(function (k) { if (row[k] !== undefined && row[k] !== null && row[k] !== '') m[k] = Math.max(0, num(row[k])); });
          if (row.imported !== undefined && row.imported !== null && row.imported !== '') m.imported = bool(row.imported);
        });
      }
    },
    recipes: {
      kind: 'table', dept: 'stores', name: { en: 'Recipes', ar: 'الوصفات' },
      why: { en: 'How much of each material goes into one unit (one box, tub or jar). Rarely changes; hand it in once and again when a recipe changes.', ar: 'كم من كل مادة يدخل في وحدة واحدة (علبة أو مرطبان). نادراً ما تتغير؛ سلّموها مرة واحدة ثم عند تغيّر الوصفة.' },
      fields: [F('product', 'Product', 'المنتج', 'ref', ['item', 'صنف'], { ref: 'product', req: true }),
        F('material', 'Material', 'المادة', 'ref', ['ingredient', 'component', 'ماده', 'مكون'], { ref: 'material', req: true }),
        F('qty', 'Quantity per unit', 'الكمية / وحدة', 'num', ['qty', 'amount', 'per unit', 'usage', 'كميه', 'استهلاك', 'للوحده'], { req: true, dec: 3 })],
      extract: function (D) { var rows = []; D.products.forEach(function (p) { for (var m in p.bom) if (p.bom[m] > 0) rows.push({ product: p.id, material: m, qty: p.bom[m] }); }); return rows; },
      apply: function (D, rows) {
        var touched = {}; rows.forEach(function (r) { touched[r.product] = true; });
        D.products.forEach(function (p) { if (touched[p.id]) p.bom = {}; });
        rows.forEach(function (row) { var p = byId(D.products, row.product); if (p && D.materials[row.material]) p.bom[row.material] = Math.max(0, row.qty); });
      }
    },
    boughtin: {
      kind: 'table', dept: 'stores', name: { en: 'Bought-in goods', ar: 'بضاعة جاهزة مشتراة' },
      why: { en: 'Finished goods you buy and resell (a partner brand): cost per case, how many cases you could buy this week, and cases already in store.', ar: 'بضاعة جاهزة تشترونها وتبيعونها (علامة شريك): كلفة الكرتونة، كم كرتونة يمكن شراؤها هذا الأسبوع، والكراتين الموجودة في المستودع.' },
      fields: [F('product', 'Product', 'المنتج', 'ref', ['item', 'brand', 'صنف'], { ref: 'product', req: true }),
        F('buyCost', 'Cost per case', 'الكلفة / كرتونة', 'num', ['cost', 'purchase price', 'كلفه', 'سعر الشراء'], { req: true, dec: 2 }),
        F('buyMax', 'Cases available to buy', 'كراتين متاحة للشراء', 'num', ['available', 'supplier max', 'متاح', 'حد الشراء'], { req: true }),
        F('open', 'Cases in store now', 'كراتين في المستودع', 'num', ['stock', 'on hand', 'مخزون', 'موجود']),
        F('kg', 'kg per case', 'كغ / كرتونة', 'num', ['weight', 'وزن'], { dec: 1 }),
        F('upc', 'Units per case', 'وحدات / كرتونة', 'num', ['units', 'pack', 'وحدات'])],
      extract: function (D) { return D.products.filter(function (p) { return !p.line; }).map(function (p) { return { product: p.id, buyCost: p.buyCost, buyMax: p.buyMax, open: p.open, kg: p.kg, upc: p.upc }; }); },
      apply: function (D, rows) {
        rows.forEach(function (row) {
          var p = byId(D.products, row.product); if (!p) return;
          p.line = null; p.bom = {};
          ['buyCost', 'buyMax', 'open', 'kg', 'upc'].forEach(function (k) { if (row[k] !== undefined && row[k] !== null && row[k] !== '') p[k] = Math.max(0, num(row[k])); });
          if (!(p.upc > 0)) p.upc = 1;
        });
      }
    },
    trucks: {
      kind: 'table', dept: 'fleet', name: { en: 'Trucks', ar: 'الشاحنات' },
      why: { en: 'Each truck type: how many are running this week, capacity in kg, hours each can work, fuel per km, and whether it is refrigerated.', ar: 'لكل نوع شاحنة: كم واحدة تعمل هذا الأسبوع، الحمولة بالكيلوغرام، ساعات عمل كل واحدة، استهلاك الوقود لكل كيلومتر، وهل هي مبرّدة.' },
      fields: [F('truck', 'Truck type', 'نوع الشاحنة', 'ref', ['type', 'vehicle', 'نوع', 'شاحنه', 'سياره'], { ref: 'truck', req: true }),
        F('count', 'How many', 'العدد', 'num', ['number', 'qty', 'units', 'عدد'], { req: true }),
        F('capKg', 'Capacity (kg)', 'الحمولة (كغ)', 'num', ['capacity', 'payload', 'load', 'حموله', 'سعه'], { req: true }),
        F('hoursEach', 'Hours per truck', 'ساعات / شاحنة', 'num', ['hours', 'available hours', 'ساعات']),
        F('fuelLkm', 'Fuel L per km', 'وقود ل / كم', 'num', ['fuel', 'consumption', 'وقود', 'استهلاك'], { dec: 2 }),
        F('wearKm', 'Wear per km', 'استهلاك / كم', 'num', ['maintenance', 'wear', 'صيانه'], { dec: 2 }),
        F('cold', 'Refrigerated', 'مبرّدة', 'bool', ['reefer', 'refrigerated', 'cold', 'مبرد', 'براد'])],
      extract: function (D) { return Object.keys(D.trucks).map(function (k) { var v = D.trucks[k]; return { truck: k, count: v.count, capKg: v.capKg, hoursEach: v.hoursEach, fuelLkm: v.fuelLkm, wearKm: v.wearKm, cold: v.cold }; }); },
      apply: function (D, rows) {
        rows.forEach(function (row) {
          var v = D.trucks[row.truck]; if (!v) return;
          ['count', 'capKg', 'hoursEach', 'fuelLkm', 'wearKm'].forEach(function (k) { if (row[k] !== undefined && row[k] !== null && row[k] !== '') v[k] = Math.max(0, num(row[k])); });
          if (row.cold !== undefined && row.cold !== null && row.cold !== '') v.cold = bool(row.cold);
        });
      }
    },
    roads: {
      kind: 'table', dept: 'fleet', name: { en: 'Regions and roads', ar: 'المناطق والطرق' },
      why: { en: 'For each region: round-trip hours from the depot this week, kilometres, and road fees per trip. Tell us if a road is closed.', ar: 'لكل منطقة: ساعات الذهاب والإياب من المستودع هذا الأسبوع، الكيلومترات، ورسوم الطريق لكل رحلة. أخبرونا إن كان طريق مغلقاً.' },
      fields: [F('region', 'Region', 'المنطقة', 'ref', ['area', 'route', 'destination', 'منطقه', 'وجهه', 'خط'], { ref: 'region', req: true }),
        F('hours', 'Round trip hours', 'ساعات ذهاباً وإياباً', 'num', ['hours', 'trip time', 'duration', 'ساعات', 'وقت', 'مده'], { req: true, dec: 1 }),
        F('km', 'km round trip', 'كم ذهاباً وإياباً', 'num', ['distance', 'km', 'مسافه', 'كم']),
        F('fees', 'Road fees per trip', 'رسوم الطريق / رحلة', 'num', ['tolls', 'fees', 'checkpoints', 'رسوم', 'حواجز']),
        F('closed', 'Road closed', 'الطريق مغلق', 'bool', ['closed', 'blocked', 'مغلق', 'مقطوع']),
        F('govs', 'Map areas', 'مناطق الخريطة', 'list', ['governorates', 'map', 'محافظات', 'خريطه'])],
      extract: function (D) { return D.regions.map(function (r) { return { region: r.id, hours: r.hours, km: r.km, fees: r.fees, closed: !!r.closed, govs: (r.govs || []).slice() }; }); },
      apply: function (D, rows) {
        rows.forEach(function (row) {
          var r = byId(D.regions, row.region); if (!r) return;
          ['hours', 'km', 'fees'].forEach(function (k) { if (row[k] !== undefined && row[k] !== null && row[k] !== '') r[k] = Math.max(0, num(row[k])); });
          if (row.closed !== undefined && row.closed !== null && row.closed !== '') r.closed = bool(row.closed);
          if (Array.isArray(row.govs) && row.govs.length) r.govs = row.govs.map(norm).map(function (g) { return g.replace(/\s+/g, ''); });
        });
      }
    },
    ops: {
      kind: 'single', dept: 'fleet', name: { en: 'Fuel and drivers', ar: 'الوقود والسائقون' },
      why: { en: 'This week’s fuel price, what a driver hour costs, and loading time per trip.', ar: 'سعر الوقود هذا الأسبوع، كلفة ساعة السائق، ووقت التحميل لكل رحلة.' },
      fields: [F('fuelPrice', 'Fuel price per litre', 'سعر ليتر الوقود', 'num', ['diesel', 'fuel', 'مازوت', 'وقود'], { req: true, dec: 2 }),
        F('driverHour', 'Driver cost per hour', 'كلفة السائق / ساعة', 'num', ['driver', 'wage', 'سائق', 'اجر'], { dec: 2 }),
        F('loadingHours', 'Loading hours per trip', 'ساعات التحميل / رحلة', 'num', ['loading', 'تحميل'], { dec: 1 })],
      extract: function (D) { return [{ fuelPrice: D.ops.fuelPrice, driverHour: D.ops.driverHour, loadingHours: D.ops.loadingHours }]; },
      apply: function (D, rows) { var row = rows[0] || {}; ['fuelPrice', 'driverHour', 'loadingHours'].forEach(function (k) { if (row[k] !== undefined && row[k] !== null && row[k] !== '') D.ops[k] = Math.max(0, num(row[k])); }); }
    },
    money: {
      kind: 'single', dept: 'finance', name: { en: 'Cash', ar: 'النقد' },
      why: { en: 'Cash available for this week’s spending, and the floor you never go below.', ar: 'النقد المتاح لإنفاق هذا الأسبوع، والحد الذي لا تنزلون تحته أبداً.' },
      fields: [F('available', 'Cash available this week', 'النقد المتاح هذا الأسبوع', 'num', ['cash', 'bank', 'balance', 'نقد', 'رصيد', 'كاش'], { req: true }),
        F('buffer', 'Never go below', 'لا تنزل تحت', 'num', ['floor', 'reserve', 'minimum', 'buffer', 'احتياطي', 'حد ادنى']),
        F('currency', 'Currency', 'العملة', 'text', ['ccy', 'عمله'])],
      extract: function (D) { return [{ available: D.cash.available, buffer: D.cash.buffer, currency: D.currency }]; },
      apply: function (D, rows) { var row = rows[0] || {}; if (row.available !== undefined && row.available !== '') D.cash.available = Math.max(0, num(row.available)); if (row.buffer !== undefined && row.buffer !== '') D.cash.buffer = Math.max(0, num(row.buffer)); if (row.currency) D.currency = String(row.currency).trim().slice(0, 6); }
    },
    credit: {
      kind: 'table', dept: 'finance', name: { en: 'Credit lines', ar: 'سقوف الدين' },
      why: { en: 'For each region, how much new credit may be extended this week. Zero means cash on delivery only.', ar: 'لكل منطقة، كم ديناً جديداً يمكن منحه هذا الأسبوع. صفر يعني نقداً عند التسليم فقط.' },
      fields: [F('region', 'Region', 'المنطقة', 'ref', ['area', 'customer', 'منطقه', 'زبون'], { ref: 'region', req: true }),
        F('creditLimit', 'Credit allowed this week', 'الدين المسموح هذا الأسبوع', 'num', ['credit', 'limit', 'credit line', 'دين', 'سقف', 'حد'], { req: true })],
      extract: function (D) { return D.regions.map(function (r) { return { region: r.id, creditLimit: r.creditLimit }; }); },
      apply: function (D, rows) { rows.forEach(function (row) { var r = byId(D.regions, row.region); if (r) r.creditLimit = Math.max(0, num(row.creditLimit)); }); }
    },
    people: {
      kind: 'single', dept: 'hr', name: { en: 'Working hours', ar: 'ساعات العمل' },
      why: { en: 'Regular production hours available this week, the most overtime allowed, and what an overtime hour costs.', ar: 'ساعات الإنتاج العادية المتاحة هذا الأسبوع، أقصى إضافي مسموح، وكلفة ساعة الإضافي.' },
      fields: [F('regular', 'Regular hours this week', 'الساعات العادية هذا الأسبوع', 'num', ['hours', 'regular', 'normal hours', 'ساعات', 'عادي', 'دوام'], { req: true }),
        F('otMax', 'Overtime allowed (hours)', 'الإضافي المسموح (ساعات)', 'num', ['overtime', 'ot', 'max overtime', 'اضافي', 'ساعات اضافيه']),
        F('otCost', 'Overtime cost per hour', 'كلفة ساعة الإضافي', 'num', ['overtime rate', 'ot rate', 'اجر اضافي', 'كلفه الاضافي'], { dec: 2 })],
      extract: function (D) { return [{ regular: D.labour.regular, otMax: D.labour.otMax, otCost: D.labour.otCost }]; },
      apply: function (D, rows) { var row = rows[0] || {}; ['regular', 'otMax', 'otCost'].forEach(function (k) { if (row[k] !== undefined && row[k] !== null && row[k] !== '') D.labour[k] = Math.max(0, num(row[k])); }); }
    },
    power: {
      kind: 'single', dept: 'utilities', name: { en: 'Power', ar: 'الكهرباء' },
      why: { en: 'Grid electricity expected this week, the base load that runs whatever happens (fridges, lights), generator capacity and its cost per kWh.', ar: 'كهرباء الشبكة المتوقعة هذا الأسبوع، الحمل الثابت الذي يعمل مهما حدث (برادات وإنارة)، سعة المولدة وكلفتها لكل كيلوواط ساعي.' },
      fields: [F('grid', 'Grid kWh this week', 'كهرباء الشبكة (كيلوواط ساعي)', 'num', ['grid', 'mains', 'electricity', 'شبكه', 'كهرباء'], { req: true }),
        F('baseLoad', 'Base load kWh', 'الحمل الثابت', 'num', ['base load', 'fixed load', 'حمل ثابت', 'برادات']),
        F('genMax', 'Generator kWh available', 'سعة المولدة', 'num', ['generator', 'genset', 'مولده', 'مولد']),
        F('genCost', 'Generator cost per kWh', 'كلفة المولدة / كيلوواط ساعي', 'num', ['generator cost', 'diesel cost', 'كلفه المولده'], { dec: 2 })],
      extract: function (D) { return [{ grid: D.power.grid, baseLoad: D.power.baseLoad, genMax: D.power.genMax, genCost: D.power.genCost }]; },
      apply: function (D, rows) { var row = rows[0] || {}; ['grid', 'baseLoad', 'genMax', 'genCost'].forEach(function (k) { if (row[k] !== undefined && row[k] !== null && row[k] !== '') D.power[k] = Math.max(0, num(row[k])); }); }
    },
    storage: {
      kind: 'single', dept: 'utilities', name: { en: 'Cold room', ar: 'البراد' },
      why: { en: 'How many cases of cheese the cold room can hold at the end of the week.', ar: 'كم كرتونة جبنة يستطيع البراد أن يحفظ في آخر الأسبوع.' },
      fields: [F('coldCap', 'Cold room capacity (cases)', 'سعة البراد (كراتين)', 'num', ['cold storage', 'cold room', 'fridge', 'براد', 'تبريد', 'سعه'], { req: true })],
      extract: function (D) { return [{ coldCap: D.storage.coldCap }]; },
      apply: function (D, rows) { var row = rows[0] || {}; if (row.coldCap !== undefined && row.coldCap !== '') D.storage.coldCap = Math.max(0, num(row.coldCap)); }
    }
  };

  // ------------------------------------------------------------------ example company (EXAMPLE FIGURES ONLY)
  function sampleData() {
    function ch(price, demand, min) { return { price: price, demand: demand, min: min || 0 }; }
    var D = {
      v: 1, currency: 'USD', week: '',
      products: [
        { id: 'tri', name: { en: 'Triangle cheese (case of 24 boxes)', ar: 'جبنة مثلثات (كرتونة 24 علبة)' }, line: 'cheese', cold: true, upc: 24, kg: 4, hours: 5, labour: 40, kwh: 40, setup: 1.5, open: 60, hold: 0.5, bom: { milkpowder: 0.045, fat: 0.035, salts: 0.003, foilbox: 1 }, buyCost: 0, buyMax: 0 },
        { id: 's200', name: { en: 'Spreadable cheese 200 g (case of 12)', ar: 'جبنة قابلة للدهن 200 غ (كرتونة 12)' }, line: 'cheese', cold: true, upc: 12, kg: 3, hours: 4, labour: 35, kwh: 35, setup: 1, open: 70, hold: 0.4, bom: { milkpowder: 0.07, fat: 0.06, salts: 0.004, tub200: 1 }, buyCost: 0, buyMax: 0 },
        { id: 's500', name: { en: 'Spreadable cheese 500 g (case of 6)', ar: 'جبنة قابلة للدهن 500 غ (كرتونة 6)' }, line: 'cheese', cold: true, upc: 6, kg: 3.5, hours: 6, labour: 38, kwh: 45, setup: 1, open: 50, hold: 0.4, bom: { milkpowder: 0.17, fat: 0.15, salts: 0.01, tub500: 1 }, buyCost: 0, buyMax: 0 },
        { id: 'makdous', name: { en: 'Makdous 650 g (case of 12)', ar: 'مكدوس 650 غ (كرتونة 12)' }, line: 'jar', cold: false, upc: 12, kg: 11, hours: 8, labour: 120, kwh: 20, setup: 2, open: 35, hold: 0.3, bom: { eggplant: 0.5, walnut: 0.06, oliveoil: 0.25, jar: 1, lid: 1 }, buyCost: 0, buyMax: 0 },
        { id: 'muhammara', name: { en: 'Muhammara 300 g (case of 12)', ar: 'محمّرة 300 غ (كرتونة 12)' }, line: 'jar', cold: false, upc: 12, kg: 5, hours: 5, labour: 70, kwh: 15, setup: 1.5, open: 20, hold: 0.3, bom: { pepper: 0.25, walnut: 0.04, oliveoil: 0.05, jar: 1, lid: 1 }, buyCost: 0, buyMax: 0 },
        { id: 'pickles', name: { en: 'Mixed pickles 650 g (case of 12)', ar: 'مخلل مشكّل 650 غ (كرتونة 12)' }, line: 'jar', cold: false, upc: 12, kg: 10, hours: 4, labour: 60, kwh: 10, setup: 1, open: 50, hold: 0.2, bom: { vegetables: 0.45, jar: 1, lid: 1 }, buyCost: 0, buyMax: 0 },
        { id: 'jam', name: { en: 'Apricot jam 400 g (case of 12)', ar: 'مربى مشمش 400 غ (كرتونة 12)' }, line: 'jar', cold: false, upc: 12, kg: 7, hours: 4, labour: 60, kwh: 18, setup: 1, open: 25, hold: 0.2, bom: { fruit: 0.35, sugar: 0.2, jar: 1, lid: 1 }, buyCost: 0, buyMax: 0 },
        { id: 'pasta', name: { en: 'Partner brand pasta (case of 20)', ar: 'معكرونة شريك (كرتونة 20)' }, line: null, cold: false, upc: 20, kg: 10, hours: 0, labour: 0, kwh: 0, setup: 0, open: 200, hold: 0.1, bom: {}, buyCost: 9.5, buyMax: 1500 }
      ],
      lines: { cheese: { name: { en: 'Cheese line', ar: 'خط الجبنة' }, hours: 150 }, jar: { name: { en: 'Jar filling line', ar: 'خط تعبئة المرطبانات' }, hours: 110 } },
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
      labour: { regular: 2400, otMax: 400, otCost: 3.0 },
      power: { grid: 1400, baseLoad: 600, genMax: 2500, genCost: 0.42 },
      cash: { available: 30000, buffer: 8000 },
      storage: { coldCap: 800 },
      regions: [
        { id: 'dam', name: { en: 'Damascus city', ar: 'مدينة دمشق' }, govs: ['damascus'], hours: 2, km: 40, fees: 0, cashShare: 0.6, creditLimit: 24000, closed: false,
          d: { tri: ch(27, 250, 120), s200: ch(16, 150, 60), s500: ch(17.5, 100, 40), makdous: ch(66, 90, 40), muhammara: ch(38, 60, 20), pickles: ch(24, 120, 50), jam: ch(31, 90, 30), pasta: ch(11, 400, 150) } },
        { id: 'rif', name: { en: 'Rural Damascus & Quneitra', ar: 'ريف دمشق والقنيطرة' }, govs: ['rif', 'quneitra'], hours: 4, km: 130, fees: 10, cashShare: 0.5, creditLimit: 12000, closed: false,
          d: { tri: ch(26, 120, 60), s200: ch(15.5, 70, 30), s500: ch(17, 40, 15), makdous: ch(64, 40, 15), muhammara: ch(37, 25, 10), pickles: ch(23.5, 60, 20), jam: ch(30, 40, 15), pasta: ch(10.8, 250, 80) } },
        { id: 'south', name: { en: 'Daraa & Suwayda', ar: 'درعا والسويداء' }, govs: ['daraa', 'suwayda'], hours: 6, km: 250, fees: 25, cashShare: 0.4, creditLimit: 7000, closed: false,
          d: { tri: ch(26.5, 70, 30), s200: ch(16, 40, 15), s500: ch(17.5, 25, 0), makdous: ch(66, 25, 0), muhammara: ch(38, 15, 0), pickles: ch(24, 40, 15), jam: ch(31, 30, 0), pasta: ch(11, 150, 40) } },
        { id: 'homs', name: { en: 'Homs', ar: 'حمص' }, govs: ['homs'], hours: 5, km: 330, fees: 30, cashShare: 0.4, creditLimit: 11000, closed: false,
          d: { tri: ch(27.5, 110, 50), s200: ch(16.5, 70, 30), s500: ch(18, 45, 20), makdous: ch(68, 45, 20), muhammara: ch(39, 30, 10), pickles: ch(25, 60, 20), jam: ch(32, 45, 15), pasta: ch(11.2, 200, 60) } },
        { id: 'hama', name: { en: 'Hama & Idlib', ar: 'حماة وإدلب' }, govs: ['hama', 'idlib'], hours: 7, km: 450, fees: 40, cashShare: 0.35, creditLimit: 8000, closed: false,
          d: { tri: ch(27.5, 80, 30), s200: ch(16.5, 50, 20), s500: ch(18, 30, 0), makdous: ch(68, 30, 0), muhammara: ch(39, 20, 0), pickles: ch(25, 40, 15), jam: ch(32, 30, 0), pasta: ch(11.2, 150, 40) } },
        { id: 'coast', name: { en: 'Latakia & Tartus', ar: 'اللاذقية وطرطوس' }, govs: ['latakia', 'tartus'], hours: 9, km: 600, fees: 50, cashShare: 0.5, creditLimit: 11000, closed: false,
          d: { tri: ch(28, 110, 40), s200: ch(17, 70, 30), s500: ch(18.5, 50, 20), makdous: ch(70, 50, 20), muhammara: ch(40, 30, 10), pickles: ch(26, 60, 20), jam: ch(33, 50, 20), pasta: ch(11.5, 150, 40) } },
        { id: 'aleppo', name: { en: 'Aleppo', ar: 'حلب' }, govs: ['aleppo'], hours: 11, km: 720, fees: 60, cashShare: 0.3, creditLimit: 18000, closed: false,
          d: { tri: ch(29, 160, 80), s200: ch(17.5, 90, 40), s500: ch(19, 60, 25), makdous: ch(72, 60, 25), muhammara: ch(42, 40, 15), pickles: ch(27, 80, 30), jam: ch(34, 60, 20), pasta: ch(11.5, 200, 60) } },
        { id: 'east', name: { en: 'Raqqa, Deir ez-Zor & Hasakeh', ar: 'الرقة ودير الزور والحسكة' }, govs: ['raqqa', 'deir', 'hasakeh'], hours: 16, km: 1100, fees: 120, cashShare: 0.7, creditLimit: 2500, closed: false,
          d: { tri: ch(32, 50, 0), s200: ch(19, 30, 0), s500: ch(21, 20, 0), makdous: ch(78, 20, 0), muhammara: ch(45, 10, 0), pickles: ch(30, 30, 0), jam: ch(37, 25, 0) } },
        { id: 'export', name: { en: 'Export (via the border)', ar: 'تصدير (عبر الحدود)' }, govs: [], hours: 8, km: 300, fees: 150, cashShare: 0.5, creditLimit: 20000, closed: false,
          d: { tri: ch(30, 100, 60), s200: ch(18, 60, 30), s500: ch(19.5, 30, 0), makdous: ch(78, 60, 30), muhammara: ch(44, 20, 0), pickles: ch(28, 10, 0), jam: ch(36, 30, 0) } }
      ],
      trucks: {
        reefer: { name: { en: 'Refrigerated 3 t', ar: 'مبرّدة 3 طن' }, cold: true, count: 2, capKg: 2800, hoursEach: 50, fuelLkm: 0.14, wearKm: 0.05 },
        dry5: { name: { en: 'Dry 5 t', ar: 'جافة 5 طن' }, cold: false, count: 2, capKg: 4800, hoursEach: 55, fuelLkm: 0.18, wearKm: 0.06 },
        dry10: { name: { en: 'Dry 10 t', ar: 'جافة 10 طن' }, cold: false, count: 1, capKg: 9500, hoursEach: 55, fuelLkm: 0.30, wearKm: 0.08 }
      },
      ops: { fuelPrice: 1.1, driverHour: 1.5, loadingHours: 1 }
    };
    return D;
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // A light sanity pass so a hand-in can never leave the data in a shape the model cannot read.
  function sanitize(D) {
    D.products = (D.products || []).filter(function (p) { return p && p.id; });
    D.regions = (D.regions || []).filter(function (r) { return r && r.id; });
    D.products.forEach(function (p) { p.bom = p.bom || {}; p.upc = p.upc > 0 ? p.upc : 1; p.kg = p.kg > 0 ? p.kg : 1; if (p.line && !D.lines[p.line]) p.line = Object.keys(D.lines)[0] || null; });
    D.regions.forEach(function (r) { r.d = r.d || {}; r.govs = r.govs || []; for (var p in r.d) if (!byId(D.products, p)) delete r.d[p]; });
    D.materials = D.materials || {}; D.lines = D.lines || {}; D.trucks = D.trucks || {};
    D.labour = D.labour || { regular: 0, otMax: 0, otCost: 0 }; D.power = D.power || { grid: 0, baseLoad: 0, genMax: 0, genCost: 0 };
    D.cash = D.cash || { available: 0, buffer: 0 }; D.storage = D.storage || { coldCap: 0 }; D.ops = D.ops || { fuelPrice: 1, driverHour: 0, loadingHours: 1 };
    D.currency = D.currency || 'USD';
    return D;
  }

  var api = { DEPTS: DEPTS, DATASETS: DATASETS, norm: norm, bool: bool, num: num, nm: nm, byId: byId, resolve: resolve, sampleData: sampleData, clone: clone, sanitize: sanitize,
    dept: function (id) { return byId(DEPTS, id); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SCHEMA = api;
})(typeof self !== 'undefined' ? self : (typeof window !== 'undefined' ? window : globalThis));
