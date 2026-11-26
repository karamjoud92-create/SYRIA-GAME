// Sky Food decision desk: the screen. Needs SkyEngine (engine.js) loaded first.
(function () {
  'use strict';
  var E = window.SkyEngine;
  var KEY = 'skyfood-desk-v1', LKEY = 'skyfood-desk-lang';
  var D, lang = 'ar', tab = 'decision', isSample = true, scen = {}, R = {};

  // ------------------------------------------------------------------ text
  var T = {
    en: {
      title: 'Sky Food Decision Desk', subtitle: 'One weekly plan that respects every department at once',
      decision: 'The decision', departments: 'Departments', whatif: 'What if', data: 'Data', week: 'Week', langBtn: 'عربي',
      sampleBanner: 'These are example figures shaped like a cheese and mouneh plant. Replace them with your real numbers under Departments.',
      profit: 'Week contribution', profitHint: 'Revenue minus materials, overtime, fuel, freight and storage',
      cashOut: 'Cash out this week', of: 'of', room: 'available above the buffer',
      service: 'Commitments met', shortUnits: 'units short', bottleneck: 'Real bottleneck', worth: 'One more {unit} is worth {v}',
      nothingBinds: 'Nothing binds: the market is the limit',
      planTitle: 'The plan', product: 'Product', produce: 'Produce', retail: 'Retail', wholesale: 'Wholesale', export: 'Export',
      fill: 'Demand filled', endStock: 'End stock', notRun: 'not run this week', units: 'units',
      buyTitle: 'Buy this week', material: 'Material', have: 'On hand + arriving', use: 'Needed', buy: 'Buy', spend: 'Spend',
      nothingToBuy: 'Nothing needs buying this week.',
      opsTitle: 'The plant this week', h: 'h', setupHours: 'changeovers', labour: 'Labour', overtime: 'overtime', power: 'Power',
      grid: 'grid', generator: 'generator', trucks: 'Domestic trucks', exportcap: 'Export shipping', cold: 'Cold storage',
      bnTitle: 'What is holding you back', bnHint: 'Each resource was given 10% more and the week re-planned. If profit did not move, that resource is not the problem this week.',
      notLimiting: 'Not limiting this week', perUnit: 'per {unit}', cash: 'Cash', demand: 'Market demand', supply: '{m} supply', labourRes: 'Labour hours', powerRes: 'Grid power',
      deptTitle: 'If one department ran the week', deptHint: 'Same plant, same limits. Each row follows one department’s instinct; every row is judged by the same economics, including the cost of a broken promise (half the price of each committed unit not delivered).',
      balanced: 'Balanced plan (this tool)', salesRow: 'Sales: say yes to every order', productionRow: 'Production: long runs, full plant', financeRow: 'Finance: no overtime, no generator, spend half the cash',
      revenue: 'Revenue', broken: 'Broken promises', unitsMade: 'Units made', changeovers: 'Changeovers', vs: 'vs balanced', net: 'Profit after promises',
      deptSales: 'Sales', price: 'Price', demandCol: 'Demand', min: 'Committed', deptProduction: 'Production', lineHours: 'Hours available this week',
      line: 'Line', machineHours: 'Machine h /1000', labourHours: 'Labour h /1000', kwh: 'kWh /1000', setup: 'Changeover h', opening: 'Opening stock', coldQ: 'Cold?', hold: 'Storage cost /unit',
      recipe: 'Recipe: material per unit', deptProcurement: 'Procurement', stock: 'In stock', arriving: 'Arriving this week', buyMax: 'Supplier can deliver', imported: 'Imported', unit: 'Unit',
      deptFinance: 'Finance', cashAvail: 'Cash available this week', buffer: 'Never go below', currency: 'Currency',
      deptLogistics: 'Logistics', domCap: 'Domestic truck capacity (units)', domCost: 'Freight per unit, domestic', expCap: 'Export capacity (units)', expCost: 'Freight per unit, export',
      deptUtilities: 'Utilities', gridKwh: 'Grid power this week (kWh)', baseLoad: 'Base load: fridges, lights (kWh)', genMax: 'Generator capacity (kWh)', genCost: 'Generator cost per kWh',
      deptHR: 'People', regular: 'Regular hours this week', otMax: 'Overtime allowed (h)', otCost: 'Overtime cost per hour',
      deptStorage: 'Storage', coldCap: 'Cold storage capacity (units)',
      addProduct: '+ Product', addMaterial: '+ Material', remove: 'Remove', nameEn: 'Name (English)', nameAr: 'Name (Arabic)', newProduct: 'New product', newMaterial: 'New material',
      wiHint: 'Tick what might happen. The week is re-planned with it, and you see what moves.',
      powercut: 'Grid power halves', powercutD: 'Half the grid hours. The generator fills in at its fuel cost.',
      devalue: 'The pound loses 20%', devalueD: 'Domestic prices and local inputs are worth less in hard currency. Exports and imports do not move.',
      shiplate: 'Imported shipments are late', shiplateD: 'Nothing imported arrives this week. You run on stock.',
      bigexport: 'A big export order lands', bigexportD: 'Export demand doubles and half of it is a firm commitment.',
      truckdown: 'A third of the trucks are down', truckdownD: 'Domestic delivery capacity falls by 30%.',
      latepayer: 'A big customer pays late', latepayerD: 'Cash available this week falls by 30%.',
      today: 'Today', withScen: 'With what you ticked', change: 'Change', noScen: 'Tick a scenario to see the difference.', bnNow: 'Bottleneck now', bnThen: 'Bottleneck then',
      dataTitle: 'Your data', copy: 'Copy', copied: 'Copied', load: 'Load', importHint: 'Paste a saved copy here and press Load.', reset: 'Back to example figures',
      badJson: 'That is not a saved copy from this tool.', saved: 'Everything is saved on this device as you type. Copy the text below to move it to another device or to keep a dated copy.',
      howTitle: 'How it decides',
      how1: 'Every department’s limits become one set of rules: machine hours, people, power, cash, trucks, storage, materials and orders.',
      how2: 'An optimizer finds the week’s plan with the highest contribution that breaks none of them. It is the mathematics that schedules airlines and refineries, at a size a phone solves in a blink.',
      how3: 'Then it asks what each limit costs you, and what each department’s instinct would have cost the company.',
      how4: 'It does not know what it was not told. A wrong number in, a confident wrong plan out. Keep the numbers honest.',
      unsolved: 'The plan could not be solved with these numbers. Check for an empty or negative field.', hour: 'hour', unit1: 'unit'
    },
    ar: {
      title: 'مكتب القرار – سكاي فود', subtitle: 'خطة أسبوعية واحدة تحترم قيود كل الأقسام معاً',
      decision: 'القرار', departments: 'الأقسام', whatif: 'ماذا لو', data: 'البيانات', week: 'الأسبوع', langBtn: 'English',
      sampleBanner: 'هذه أرقام تجريبية على شكل معمل جبنة ومونة. استبدلها بأرقامك الحقيقية في تبويب الأقسام.',
      profit: 'ربح الأسبوع (المساهمة)', profitHint: 'الإيراد ناقص المواد والإضافي والمازوت والنقل والتخزين',
      cashOut: 'النقد الخارج هذا الأسبوع', of: 'من', room: 'متاحة فوق الاحتياطي',
      service: 'الالتزامات المنفَّذة', shortUnits: 'وحدة ناقصة', bottleneck: 'العائق الحقيقي', worth: 'كل {unit} إضافية تساوي {v}',
      nothingBinds: 'لا شيء يعيقك: السوق هو الحد',
      planTitle: 'الخطة', product: 'المنتج', produce: 'الإنتاج', retail: 'تجزئة', wholesale: 'جملة', export: 'تصدير',
      fill: 'تغطية الطلب', endStock: 'مخزون آخر الأسبوع', notRun: 'لا يُنتَج هذا الأسبوع', units: 'وحدة',
      buyTitle: 'مشتريات الأسبوع', material: 'المادة', have: 'موجود + وارد', use: 'المطلوب', buy: 'اشترِ', spend: 'التكلفة',
      nothingToBuy: 'لا حاجة لشراء شيء هذا الأسبوع.',
      opsTitle: 'المعمل هذا الأسبوع', h: 'س', setupHours: 'تبديل', labour: 'العمال', overtime: 'إضافي', power: 'الكهرباء',
      grid: 'الشبكة', generator: 'المولدة', trucks: 'الشاحنات الداخلية', exportcap: 'شحن التصدير', cold: 'البراد',
      bnTitle: 'ما الذي يعيقك', bnHint: 'أعطينا كل مورد 10% زيادة وأعدنا تخطيط الأسبوع. إذا لم يتحرك الربح فهذا المورد ليس المشكلة هذا الأسبوع.',
      notLimiting: 'لا يعيقك هذا الأسبوع', perUnit: 'لكل {unit}', cash: 'النقد', demand: 'طلب السوق', supply: 'توريد {m}', labourRes: 'ساعات العمال', powerRes: 'كهرباء الشبكة',
      deptTitle: 'لو أدار قسم واحد الأسبوع', deptHint: 'نفس المعمل ونفس الحدود. كل سطر يتبع غريزة قسم واحد، وكل الأسطر تُحكم بنفس الحساب، بما فيه ثمن الوعد المكسور (نصف سعر كل وحدة ملتزَم بها ولم تُسلَّم).',
      balanced: 'الخطة المتوازنة (هذه الأداة)', salesRow: 'المبيعات: نعم لكل طلب', productionRow: 'الإنتاج: تشغيل طويل ومعمل ممتلئ', financeRow: 'المالية: بلا إضافي ولا مولدة، أنفق نصف النقد',
      revenue: 'الإيراد', broken: 'وعود مكسورة', unitsMade: 'الوحدات المنتجة', changeovers: 'تبديلات', vs: 'مقابل المتوازنة', net: 'الربح بعد الوعود',
      deptSales: 'المبيعات', price: 'السعر', demandCol: 'الطلب', min: 'ملتزَم به', deptProduction: 'الإنتاج', lineHours: 'الساعات المتاحة هذا الأسبوع',
      line: 'الخط', machineHours: 'ساعات ماكينة /1000', labourHours: 'ساعات عمل /1000', kwh: 'كيلوواط ساعي /1000', setup: 'ساعات التبديل', opening: 'مخزون البداية', coldQ: 'براد؟', hold: 'تكلفة تخزين /وحدة',
      recipe: 'الوصفة: مادة لكل وحدة', deptProcurement: 'المشتريات', stock: 'في المخزن', arriving: 'وارد هذا الأسبوع', buyMax: 'يستطيع المورد تسليم', imported: 'مستورد', unit: 'الوحدة',
      deptFinance: 'المالية', cashAvail: 'النقد المتاح هذا الأسبوع', buffer: 'لا تنزل تحت', currency: 'العملة',
      deptLogistics: 'النقل', domCap: 'سعة الشاحنات الداخلية (وحدات)', domCost: 'نقل الوحدة داخلياً', expCap: 'سعة التصدير (وحدات)', expCost: 'نقل الوحدة للتصدير',
      deptUtilities: 'الطاقة', gridKwh: 'كهرباء الشبكة هذا الأسبوع (كيلوواط ساعي)', baseLoad: 'الحمل الثابت: برادات وإنارة (كيلوواط ساعي)', genMax: 'سعة المولدة (كيلوواط ساعي)', genCost: 'تكلفة المولدة لكل كيلوواط ساعي',
      deptHR: 'العمال', regular: 'ساعات العمل العادية هذا الأسبوع', otMax: 'الإضافي المسموح (س)', otCost: 'تكلفة ساعة الإضافي',
      deptStorage: 'التخزين', coldCap: 'سعة البراد (وحدات)',
      addProduct: '+ منتج', addMaterial: '+ مادة', remove: 'حذف', nameEn: 'الاسم (إنكليزي)', nameAr: 'الاسم (عربي)', newProduct: 'منتج جديد', newMaterial: 'مادة جديدة',
      wiHint: 'اختر ما قد يحدث. يُعاد تخطيط الأسبوع معه وترى ما الذي تحرّك.',
      powercut: 'كهرباء الشبكة تنقص للنصف', powercutD: 'نصف ساعات الشبكة. المولدة تعوّض بتكلفة مازوتها.',
      devalue: 'الليرة تخسر 20%', devalueD: 'الأسعار المحلية والمواد المحلية تساوي أقل بالعملة الصعبة. التصدير والمستوردات لا تتغير.',
      shiplate: 'الشحنات المستوردة تتأخر', shiplateD: 'لا يصل أي مستورد هذا الأسبوع. تعمل على المخزون.',
      bigexport: 'طلبية تصدير كبيرة', bigexportD: 'طلب التصدير يتضاعف ونصفه التزام ثابت.',
      truckdown: 'ثلث الشاحنات معطّل', truckdownD: 'سعة التوزيع الداخلي تنقص 30%.',
      latepayer: 'عميل كبير يتأخر بالدفع', latepayerD: 'النقد المتاح هذا الأسبوع ينقص 30%.',
      today: 'الآن', withScen: 'مع ما اخترته', change: 'التغيير', noScen: 'اختر سيناريو لترى الفرق.', bnNow: 'العائق الآن', bnThen: 'العائق عندها',
      dataTitle: 'بياناتك', copy: 'نسخ', copied: 'نُسخ', load: 'تحميل', importHint: 'الصق نسخة محفوظة هنا واضغط تحميل.', reset: 'العودة إلى الأرقام التجريبية',
      badJson: 'هذه ليست نسخة محفوظة من هذه الأداة.', saved: 'كل شيء يُحفظ على هذا الجهاز أثناء الكتابة. انسخ النص أدناه لنقله إلى جهاز آخر أو للاحتفاظ بنسخة مؤرَّخة.',
      howTitle: 'كيف تقرر',
      how1: 'حدود كل قسم تصبح مجموعة قواعد واحدة: ساعات الماكينات، العمال، الكهرباء، النقد، الشاحنات، التخزين، المواد والطلبات.',
      how2: 'مُحسِّن رياضي يجد خطة الأسبوع ذات أعلى ربح دون أن يخالف أي قاعدة. إنها الرياضيات التي تجدول الطيران والمصافي، لكن بحجم يحلّه الهاتف في لحظة.',
      how3: 'ثم تسأل: ما الذي يكلفك كل حد؟ وماذا كانت ستكلف الشركة غريزة كل قسم؟',
      how4: 'الأداة لا تعرف ما لم يُقال لها. رقم خاطئ يدخل، خطة خاطئة وواثقة تخرج. أبقِ الأرقام صادقة.',
      unsolved: 'تعذّر حلّ الخطة بهذه الأرقام. تحقق من حقل فارغ أو سالب.', hour: 'ساعة', unit1: 'وحدة'
    }
  };
  function t(k, vars) {
    var s = T[lang][k] !== undefined ? T[lang][k] : (T.en[k] !== undefined ? T.en[k] : k);
    if (vars) for (var v in vars) s = s.split('{' + v + '}').join(vars[v]);
    return s;
  }
  function nm(o) { return o ? (o[lang] || o.en || o.ar || '') : ''; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n, dec) { if (!isFinite(n)) return '–'; return Number(n).toLocaleString('en-US', { maximumFractionDigits: dec || 0, minimumFractionDigits: dec || 0 }); }
  function money(n, dec) { return fmt(n, dec) + ' ' + esc(D.currency || ''); }
  function pct(x) { return fmt(x * 100) + '%'; }
  function signed(n, dec) { var s = fmt(Math.abs(n), dec); return n > 1e-6 ? '+' + s : n < -1e-6 ? '−' + s : s; }

  // ------------------------------------------------------------------ state
  function load() {
    try { var s = localStorage.getItem(KEY); if (s) { var o = JSON.parse(s); if (o && o.data && o.data.products) { D = o.data; isSample = !!o.sample; } } } catch (e) { }
    try { lang = localStorage.getItem(LKEY) || lang; } catch (e) { }
    if (!D) { D = E.sampleData(); isSample = true; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ data: D, sample: isSample })); localStorage.setItem(LKEY, lang); } catch (e) { } }
  function activeScen() { return Object.keys(scen).filter(function (k) { return scen[k]; }); }
  function compute() {
    R.base = E.solve(D, 'balanced');
    if (R.base.status === 'optimal') {
      R.bn = E.bottlenecks(D, R.base);
      R.dp = E.departmentPlans(D);
      var keys = activeScen();
      if (keys.length) { var d2 = E.applyScenarios(D, keys); R.scen = E.solve(d2, 'balanced'); R.scenBn = R.scen.status === 'optimal' ? E.bottlenecks(d2, R.scen) : null; } else { R.scen = null; }
    }
  }
  var timer = null;
  function changed(structural) {
    isSample = false; save();
    clearTimeout(timer);
    timer = setTimeout(function () { compute(); render(structural); }, structural ? 0 : 250);
  }

  // ------------------------------------------------------------------ helpers for display
  function resName(b) {
    if (b.kind === 'line') return nm(D.lines[b.key].name);
    if (b.kind === 'material') return t('supply', { m: nm(D.materials[b.key].name) });
    if (b.kind === 'labour') return t('labourRes');
    if (b.kind === 'power') return t('powerRes');
    return t(b.key);
  }
  function unitName(u) { return u === 'h' ? t('hour') : u === 'pc' ? t('unit1') : esc(u); }
  function bar(v, max, cls) {
    var w = max > 0 ? Math.min(100, Math.max(0, v / max * 100)) : 0;
    return '<div class="bar ' + (cls || '') + '"><span style="width:' + w.toFixed(1) + '%"></span></div>';
  }
  function tone(ratio) { return ratio > 0.98 ? 'bad' : ratio > 0.85 ? 'warn' : 'good'; }
  function prodById(id) { for (var i = 0; i < D.products.length; i++) if (D.products[i].id === id) return D.products[i]; return null; }

  // ------------------------------------------------------------------ views
  function viewDecision() {
    var b = R.base, h = '';
    if (isSample) h += '<div class="banner">' + esc(t('sampleBanner')) + '</div>';
    if (!b || b.status !== 'optimal') return h + '<div class="banner bad">' + esc(t('unsolved')) + '</div>';
    var room = Math.max(0, D.cash.available - D.cash.buffer);
    var top = R.bn && R.bn.length && R.bn[0].tight ? R.bn[0] : null;
    h += '<section class="tiles">';
    h += tile(t('profit'), money(b.profit), t('profitHint'));
    h += tile(t('cashOut'), money(b.cashOut), t('of') + ' ' + money(room) + ' ' + t('room'), bar(b.cashOut, room, tone(b.cashOut / Math.max(1, room))));
    h += tile(t('service'), pct(b.service), fmt(b.shortUnits) + ' ' + t('shortUnits'), bar(b.service, 1, b.service > 0.999 ? 'good' : b.service > 0.9 ? 'warn' : 'bad'));
    h += tile(t('bottleneck'), top ? esc(resName(top)) : esc(t('nothingBinds')), top ? esc(t('worth', { unit: unitName(top.unit), v: money(top.value, top.value < 10 ? 2 : 0) })) : '');
    h += '</section>';

    // The plan
    h += '<section><h2>' + esc(t('planTitle')) + '</h2><div class="scroll"><table class="plan"><thead><tr><th>' + esc(t('product')) + '</th><th class="num">' + esc(t('produce')) + '</th>';
    D.channels.forEach(function (ch) { h += '<th class="num">' + esc(t(ch)) + '</th>'; });
    h += '<th>' + esc(t('fill')) + '</th><th class="num">' + esc(t('endStock')) + '</th></tr></thead><tbody>';
    b.products.forEach(function (pr) {
      var p = prodById(pr.id), fill = pr.demandTotal > 0 ? pr.soldTotal / pr.demandTotal : 1;
      h += '<tr><td>' + esc(nm(p.name)) + (pr.runs ? '' : '<div class="muted small">' + esc(t('notRun')) + '</div>') + '</td><td class="num strong">' + fmt(pr.produce) + '</td>';
      D.channels.forEach(function (ch) {
        var cc = p.ch[ch] || { demand: 0, min: 0 }, s = pr.sell[ch], sh = pr.short[ch];
        h += '<td class="num">' + fmt(s) + '<div class="muted small">/ ' + fmt(cc.demand) + (sh > 0.5 ? ' <b class="bad-t">−' + fmt(sh) + '</b>' : '') + '</div></td>';
      });
      h += '<td class="w">' + bar(fill, 1, fill > 0.95 ? 'good' : 'warn') + '<span class="small">' + pct(fill) + '</span></td><td class="num">' + fmt(pr.inv) + '</td></tr>';
    });
    h += '</tbody></table></div></section>';

    // Buying
    var buys = b.materials.filter(function (m) { return m.buy > 0.5 || m.use > 0.5; });
    h += '<section><h2>' + esc(t('buyTitle')) + '</h2>';
    if (!buys.some(function (m) { return m.buy > 0.5; })) h += '<p class="muted">' + esc(t('nothingToBuy')) + '</p>';
    h += '<div class="scroll"><table><thead><tr><th>' + esc(t('material')) + '</th><th class="num">' + esc(t('have')) + '</th><th class="num">' + esc(t('use')) + '</th><th class="num">' + esc(t('buy')) + '</th><th class="num">' + esc(t('spend')) + '</th></tr></thead><tbody>';
    buys.forEach(function (m) {
      var M = D.materials[m.id];
      h += '<tr' + (m.buy > 0.5 ? ' class="hl"' : '') + '><td>' + esc(nm(M.name)) + ' <span class="muted small">' + esc(M.unit) + (M.imported ? ' · ' + esc(t('imported')) : '') + '</span></td><td class="num">' + fmt(m.have) + '</td><td class="num">' + fmt(m.use) + '</td><td class="num strong">' + (m.buy > 0.5 ? fmt(m.buy) : '–') + '</td><td class="num">' + (m.buy > 0.5 ? money(m.spend) : '–') + '</td></tr>';
    });
    h += '</tbody></table></div></section>';

    // Operations
    h += '<section><h2>' + esc(t('opsTitle')) + '</h2><div class="ops">';
    for (var L in b.lines) {
      var l = b.lines[L], used = l.hours + l.setup;
      h += opsRow(nm(D.lines[L].name), fmt(l.hours, 1) + ' + ' + fmt(l.setup, 1) + ' ' + t('setupHours') + ' / ' + fmt(l.cap) + ' ' + t('h'), bar(used, l.cap, tone(used / Math.max(1, l.cap))));
    }
    h += opsRow(t('labour'), fmt(b.labourHours) + ' / ' + fmt(D.labour.regular) + ' ' + t('h') + (b.otHours > 0.5 ? ' + ' + fmt(b.otHours) + ' ' + t('overtime') : ''), bar(b.labourHours, D.labour.regular + D.labour.otMax, b.otHours > 0.5 ? 'warn' : 'good'));
    h += opsRow(t('power'), fmt(b.kwh) + ' kWh: ' + fmt(b.gridKwh) + ' ' + t('grid') + (b.genKwh > 0.5 ? ' + ' + fmt(b.genKwh) + ' ' + t('generator') : ''), bar(b.kwh, D.power.grid + D.power.genMax, b.genKwh > 0.5 ? 'warn' : 'good'));
    h += opsRow(t('trucks'), fmt(b.domesticUnits) + ' / ' + fmt(D.logistics.domesticCap), bar(b.domesticUnits, D.logistics.domesticCap, tone(b.domesticUnits / Math.max(1, D.logistics.domesticCap))));
    h += opsRow(t('exportcap'), fmt(b.exportUnits) + ' / ' + fmt(D.logistics.exportCap), bar(b.exportUnits, D.logistics.exportCap, tone(b.exportUnits / Math.max(1, D.logistics.exportCap))));
    h += opsRow(t('cold'), fmt(b.coldUsed) + ' / ' + fmt(D.storage.coldCap), bar(b.coldUsed, D.storage.coldCap, tone(b.coldUsed / Math.max(1, D.storage.coldCap))));
    h += '</div></section>';

    // Bottlenecks
    if (R.bn) {
      var tight = R.bn.filter(function (x) { return x.tight; }), loose = R.bn.filter(function (x) { return !x.tight; });
      var maxGain = tight.length ? tight[0].gain : 1;
      h += '<section><h2>' + esc(t('bnTitle')) + '</h2><p class="muted">' + esc(t('bnHint')) + '</p><div class="bn">';
      tight.forEach(function (x, i) {
        h += '<div class="bnrow' + (i === 0 ? ' first' : '') + '"><div class="bnname">' + esc(resName(x)) + '</div>' + bar(x.gain, maxGain, i === 0 ? 'bad' : 'warn') +
          '<div class="bnval">' + money(x.value, x.value < 10 ? 2 : 0) + ' <span class="muted small">' + esc(t('perUnit', { unit: unitName(x.unit) })) + '</span></div></div>';
      });
      if (!tight.length) h += '<p>' + esc(t('nothingBinds')) + '</p>';
      if (loose.length) h += '<p class="muted small">' + esc(t('notLimiting')) + ': ' + loose.map(function (x) { return esc(resName(x)); }).join(' · ') + '</p>';
      h += '</div></section>';
    }

    // Departments compared
    if (R.dp) {
      var rows = [['balanced', t('balanced')], ['sales', t('salesRow')], ['production', t('productionRow')], ['finance', t('financeRow')]];
      var base = R.dp.balanced;
      h += '<section><h2>' + esc(t('deptTitle')) + '</h2><p class="muted">' + esc(t('deptHint')) + '</p><div class="scroll"><table class="cmp"><thead><tr><th></th><th class="num">' + esc(t('profit')) + '</th><th class="num">' + esc(t('broken')) + '</th><th class="num">' + esc(t('net')) + '</th><th class="num">' + esc(t('vs')) + '</th><th class="num">' + esc(t('revenue')) + '</th><th class="num">' + esc(t('cashOut')) + '</th><th class="num">' + esc(t('service')) + '</th><th class="num">' + esc(t('unitsMade')) + '</th><th class="num">' + esc(t('overtime')) + '</th><th class="num">' + esc(t('generator')) + '</th><th class="num">' + esc(t('changeovers')) + '</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        var p = R.dp[r[0]]; if (!p || p.status !== 'optimal') return;
        var diff = p.score - base.score;
        h += '<tr class="' + (r[0] === 'balanced' ? 'hl' : '') + '"><td>' + esc(r[1]) + '</td><td class="num">' + money(p.profit) + '</td><td class="num">' + (p.penalty > 0.5 ? '−' + money(p.penalty) : '–') + '</td><td class="num strong">' + money(p.score) + '</td><td class="num ' + (diff < -0.5 ? 'bad-t' : '') + '">' + (r[0] === 'balanced' ? '' : signed(diff) + ' ' + esc(D.currency)) + '</td><td class="num">' + money(p.revenue) + '</td><td class="num">' + money(p.cashOut) + '</td><td class="num">' + pct(p.service) + '</td><td class="num">' + fmt(p.units) + '</td><td class="num">' + fmt(p.otHours) + ' ' + t('h') + '</td><td class="num">' + fmt(p.genKwh) + ' kWh</td><td class="num">' + fmt(p.runs) + '</td></tr>';
      });
      h += '</tbody></table></div></section>';
    }
    return h;
  }
  function tile(label, value, sub, barHtml) { return '<div class="tile"><div class="label">' + esc(label) + '</div><div class="value">' + value + '</div>' + (barHtml || '') + '<div class="sub">' + sub + '</div></div>'; }
  function opsRow(name, text, barHtml) { return '<div class="opsrow"><div class="opsname">' + esc(name) + '</div>' + barHtml + '<div class="opstext small">' + esc(text) + '</div></div>'; }

  // Input helpers: data-path points at the field inside D.
  function inp(path, val, opts) {
    opts = opts || {};
    var id = 'f_' + path.replace(/[^a-zA-Z0-9]/g, '_');
    if (opts.type === 'checkbox') return '<input id="' + id + '" type="checkbox" data-path="' + esc(path) + '" data-kind="bool"' + (val ? ' checked' : '') + '>';
    if (opts.type === 'text') return '<input id="' + id + '" type="text" data-path="' + esc(path) + '" data-kind="text" value="' + esc(val) + '">';
    if (opts.type === 'select') {
      var s = '<select id="' + id + '" data-path="' + esc(path) + '" data-kind="text">';
      opts.options.forEach(function (o) { s += '<option value="' + esc(o[0]) + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; });
      return s + '</select>';
    }
    return '<input id="' + id + '" type="number" inputmode="decimal" step="' + (opts.step || 'any') + '" min="0" data-path="' + esc(path) + '" data-kind="num" value="' + esc(val) + '">';
  }
  function field(label, html) { return '<label class="field"><span>' + esc(label) + '</span>' + html + '</label>'; }

  function viewDepartments() {
    var h = '', i, m;
    // Sales
    h += '<details open><summary>' + esc(t('deptSales')) + '</summary><div class="scroll"><table class="edit"><thead><tr><th rowspan="2">' + esc(t('product')) + '</th>';
    D.channels.forEach(function (ch) { h += '<th colspan="3" class="grp">' + esc(t(ch)) + '</th>'; });
    h += '</tr><tr>';
    D.channels.forEach(function () { h += '<th>' + esc(t('price')) + '</th><th>' + esc(t('demandCol')) + '</th><th>' + esc(t('min')) + '</th>'; });
    h += '</tr></thead><tbody>';
    D.products.forEach(function (p, i) {
      h += '<tr><td>' + esc(nm(p.name)) + '</td>';
      D.channels.forEach(function (ch) {
        if (!p.ch[ch]) p.ch[ch] = { price: 0, demand: 0, min: 0 };
        var base = 'products.' + i + '.ch.' + ch + '.';
        h += '<td>' + inp(base + 'price', p.ch[ch].price, { step: '0.01' }) + '</td><td>' + inp(base + 'demand', p.ch[ch].demand) + '</td><td>' + inp(base + 'min', p.ch[ch].min) + '</td>';
      });
      h += '</tr>';
    });
    h += '</tbody></table></div></details>';

    // Production
    h += '<details><summary>' + esc(t('deptProduction')) + '</summary><div class="fields">';
    for (var L in D.lines) h += field(nm(D.lines[L].name) + ' · ' + t('lineHours'), inp('lines.' + L + '.hours', D.lines[L].hours));
    h += '</div><div class="scroll"><table class="edit"><thead><tr><th>' + esc(t('product')) + '</th><th>' + esc(t('line')) + '</th><th>' + esc(t('machineHours')) + '</th><th>' + esc(t('labourHours')) + '</th><th>' + esc(t('kwh')) + '</th><th>' + esc(t('setup')) + '</th><th>' + esc(t('opening')) + '</th><th>' + esc(t('coldQ')) + '</th><th>' + esc(t('hold')) + '</th><th>' + esc(t('nameEn')) + '</th><th>' + esc(t('nameAr')) + '</th><th></th></tr></thead><tbody>';
    var lineOpts = Object.keys(D.lines).map(function (L) { return [L, nm(D.lines[L].name)]; });
    D.products.forEach(function (p, i) {
      var b = 'products.' + i + '.';
      h += '<tr><td>' + esc(nm(p.name)) + '</td><td>' + inp(b + 'line', p.line, { type: 'select', options: lineOpts }) + '</td><td>' + inp(b + 'hours', p.hours, { step: '0.1' }) + '</td><td>' + inp(b + 'labour', p.labour, { step: '0.1' }) + '</td><td>' + inp(b + 'kwh', p.kwh, { step: '0.1' }) + '</td><td>' + inp(b + 'setup', p.setup, { step: '0.1' }) + '</td><td>' + inp(b + 'open', p.open) + '</td><td class="c">' + inp(b + 'cold', p.cold, { type: 'checkbox' }) + '</td><td>' + inp(b + 'hold', p.hold, { step: '0.01' }) + '</td><td>' + inp(b + 'name.en', p.name.en, { type: 'text' }) + '</td><td>' + inp(b + 'name.ar', p.name.ar, { type: 'text' }) + '</td><td><button class="x" data-act="rmprod" data-i="' + i + '" title="' + esc(t('remove')) + '">×</button></td></tr>';
    });
    h += '</tbody></table></div><p><button data-act="addprod">' + esc(t('addProduct')) + '</button></p>';
    // Recipe matrix
    var mats = Object.keys(D.materials);
    h += '<h3>' + esc(t('recipe')) + '</h3><div class="scroll"><table class="edit recipe"><thead><tr><th>' + esc(t('product')) + '</th>';
    mats.forEach(function (m) { h += '<th>' + esc(nm(D.materials[m].name)) + '<div class="muted small">' + esc(D.materials[m].unit) + '</div></th>'; });
    h += '</tr></thead><tbody>';
    D.products.forEach(function (p, i) {
      h += '<tr><td>' + esc(nm(p.name)) + '</td>';
      mats.forEach(function (m) { h += '<td>' + inp('products.' + i + '.bom.' + m, p.bom[m] || 0, { step: '0.001' }) + '</td>'; });
      h += '</tr>';
    });
    h += '</tbody></table></div></details>';

    // Procurement
    h += '<details><summary>' + esc(t('deptProcurement')) + '</summary><div class="scroll"><table class="edit"><thead><tr><th>' + esc(t('material')) + '</th><th>' + esc(t('unit')) + '</th><th>' + esc(t('stock')) + '</th><th>' + esc(t('arriving')) + '</th><th>' + esc(t('price')) + '</th><th>' + esc(t('buyMax')) + '</th><th>' + esc(t('imported')) + '</th><th>' + esc(t('nameEn')) + '</th><th>' + esc(t('nameAr')) + '</th><th></th></tr></thead><tbody>';
    mats.forEach(function (m) {
      var M = D.materials[m], b = 'materials.' + m + '.';
      h += '<tr><td>' + esc(nm(M.name)) + '</td><td>' + inp(b + 'unit', M.unit, { type: 'text' }) + '</td><td>' + inp(b + 'stock', M.stock) + '</td><td>' + inp(b + 'arriving', M.arriving) + '</td><td>' + inp(b + 'price', M.price, { step: '0.01' }) + '</td><td>' + inp(b + 'buyMax', M.buyMax) + '</td><td class="c">' + inp(b + 'imported', M.imported, { type: 'checkbox' }) + '</td><td>' + inp(b + 'name.en', M.name.en, { type: 'text' }) + '</td><td>' + inp(b + 'name.ar', M.name.ar, { type: 'text' }) + '</td><td><button class="x" data-act="rmmat" data-m="' + esc(m) + '" title="' + esc(t('remove')) + '">×</button></td></tr>';
    });
    h += '</tbody></table></div><p><button data-act="addmat">' + esc(t('addMaterial')) + '</button></p></details>';

    // Finance, logistics, utilities, people, storage
    h += '<details><summary>' + esc(t('deptFinance')) + '</summary><div class="fields">' + field(t('cashAvail'), inp('cash.available', D.cash.available)) + field(t('buffer'), inp('cash.buffer', D.cash.buffer)) + field(t('currency'), inp('currency', D.currency, { type: 'text' })) + '</div></details>';
    h += '<details><summary>' + esc(t('deptLogistics')) + '</summary><div class="fields">' + field(t('domCap'), inp('logistics.domesticCap', D.logistics.domesticCap)) + field(t('domCost'), inp('logistics.domesticCost', D.logistics.domesticCost, { step: '0.01' })) + field(t('expCap'), inp('logistics.exportCap', D.logistics.exportCap)) + field(t('expCost'), inp('logistics.exportCost', D.logistics.exportCost, { step: '0.01' })) + '</div></details>';
    h += '<details><summary>' + esc(t('deptUtilities')) + '</summary><div class="fields">' + field(t('gridKwh'), inp('power.grid', D.power.grid)) + field(t('baseLoad'), inp('power.baseLoad', D.power.baseLoad)) + field(t('genMax'), inp('power.genMax', D.power.genMax)) + field(t('genCost'), inp('power.genCost', D.power.genCost, { step: '0.01' })) + '</div></details>';
    h += '<details><summary>' + esc(t('deptHR')) + '</summary><div class="fields">' + field(t('regular'), inp('labour.regular', D.labour.regular)) + field(t('otMax'), inp('labour.otMax', D.labour.otMax)) + field(t('otCost'), inp('labour.otCost', D.labour.otCost, { step: '0.01' })) + '</div></details>';
    h += '<details><summary>' + esc(t('deptStorage')) + '</summary><div class="fields">' + field(t('coldCap'), inp('storage.coldCap', D.storage.coldCap)) + '</div></details>';
    return h;
  }

  function viewWhatIf() {
    var h = '<p class="muted">' + esc(t('wiHint')) + '</p><div class="scen">';
    Object.keys(E.SCENARIOS).forEach(function (k) {
      h += '<label class="scenrow' + (scen[k] ? ' on' : '') + '"><input type="checkbox" data-scen="' + k + '"' + (scen[k] ? ' checked' : '') + '><div><b>' + esc(t(k)) + '</b><div class="muted small">' + esc(t(k + 'D')) + '</div></div></label>';
    });
    h += '</div>';
    var a = R.base, b = R.scen;
    if (!b) return h + '<p class="muted">' + esc(t('noScen')) + '</p>';
    if (b.status !== 'optimal') return h + '<div class="banner bad">' + esc(t('unsolved')) + '</div>';
    function row(label, va, vb, f, lowerIsBetter) {
      var d = vb - va, cls = Math.abs(d) < 0.5 ? '' : ((d > 0) !== !!lowerIsBetter ? 'good-t' : 'bad-t');
      return '<tr><td>' + esc(label) + '</td><td class="num">' + f(va) + '</td><td class="num strong">' + f(vb) + '</td><td class="num ' + cls + '">' + (Math.abs(d) < 0.5 ? '–' : signed(d)) + '</td></tr>';
    }
    var topA = R.bn && R.bn.length && R.bn[0].tight ? resName(R.bn[0]) : t('nothingBinds');
    var topB = R.scenBn && R.scenBn.length && R.scenBn[0].tight ? resName(R.scenBn[0]) : t('nothingBinds');
    h += '<div class="scroll"><table class="cmp"><thead><tr><th></th><th class="num">' + esc(t('today')) + '</th><th class="num">' + esc(t('withScen')) + '</th><th class="num">' + esc(t('change')) + '</th></tr></thead><tbody>';
    h += row(t('profit'), a.profit, b.profit, function (v) { return money(v); });
    h += row(t('revenue'), a.revenue, b.revenue, function (v) { return money(v); });
    h += row(t('cashOut'), a.cashOut, b.cashOut, function (v) { return money(v); }, true);
    h += row(t('broken'), a.shortUnits, b.shortUnits, function (v) { return fmt(v); }, true);
    h += row(t('unitsMade'), a.units, b.units, function (v) { return fmt(v); });
    h += row(t('overtime') + ' (' + t('h') + ')', a.otHours, b.otHours, function (v) { return fmt(v); }, true);
    h += row(t('generator') + ' (kWh)', a.genKwh, b.genKwh, function (v) { return fmt(v); }, true);
    h += '<tr><td>' + esc(t('bottleneck')) + '</td><td class="num">' + esc(topA) + '</td><td class="num strong">' + esc(topB) + '</td><td></td></tr>';
    h += '</tbody></table></div>';
    h += '<h3>' + esc(t('planTitle')) + '</h3><div class="scroll"><table class="cmp"><thead><tr><th>' + esc(t('product')) + '</th><th class="num">' + esc(t('today')) + '</th><th class="num">' + esc(t('withScen')) + '</th><th class="num">' + esc(t('change')) + '</th></tr></thead><tbody>';
    a.products.forEach(function (pa, i) { var pb = b.products[i]; h += row(nm(prodById(pa.id).name), pa.produce, pb.produce, function (v) { return fmt(v); }); });
    h += '</tbody></table></div>';
    return h;
  }

  function viewData() {
    var h = '<p class="muted">' + esc(t('saved')) + '</p>';
    h += '<p><button data-act="copy">' + esc(t('copy')) + '</button> <span id="copymsg" class="muted small"></span></p>';
    h += '<textarea id="exportbox" readonly spellcheck="false">' + esc(JSON.stringify(D, null, 1)) + '</textarea>';
    h += '<p class="muted">' + esc(t('importHint')) + '</p><textarea id="importbox" spellcheck="false" placeholder="{ ... }"></textarea>';
    h += '<p><button data-act="import">' + esc(t('load')) + '</button> <button class="ghost" data-act="reset">' + esc(t('reset')) + '</button> <span id="importmsg" class="small bad-t"></span></p>';
    h += '<h2>' + esc(t('howTitle')) + '</h2><ol class="how"><li>' + esc(t('how1')) + '</li><li>' + esc(t('how2')) + '</li><li>' + esc(t('how3')) + '</li><li>' + esc(t('how4')) + '</li></ol>';
    return h;
  }

  // ------------------------------------------------------------------ render
  function render(structural) {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('title');
    var $ = function (id) { return document.getElementById(id); };
    $('title').textContent = t('title'); $('subtitle').textContent = t('subtitle'); $('langbtn').textContent = t('langBtn');
    $('weeklbl').textContent = t('week'); $('weekinp').value = D.week || '';
    ['decision', 'departments', 'whatif', 'data'].forEach(function (k) {
      var el = $('tab-' + k); el.textContent = t(k); el.classList.toggle('on', tab === k); el.setAttribute('aria-selected', tab === k ? 'true' : 'false');
    });
    var view = $('view');
    if (tab === 'departments' && structural === false && view.dataset.view === 'departments') return;  // keep focus while typing
    var wasOpen = view.dataset.view === tab ? Array.prototype.map.call(view.querySelectorAll('details'), function (d) { return d.open; }) : null;
    view.dataset.view = tab;
    view.innerHTML = tab === 'decision' ? viewDecision() : tab === 'departments' ? viewDepartments() : tab === 'whatif' ? viewWhatIf() : viewData();
    if (wasOpen) Array.prototype.forEach.call(view.querySelectorAll('details'), function (d, i) { if (wasOpen[i] !== undefined) d.open = wasOpen[i]; });   // keep sections open across a re-render
  }

  // ------------------------------------------------------------------ events
  function setPath(path, value) {
    var parts = path.split('.'), o = D;
    for (var i = 0; i < parts.length - 1; i++) { if (o[parts[i]] === undefined) o[parts[i]] = {}; o = o[parts[i]]; }
    o[parts[parts.length - 1]] = value;
  }
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (el.dataset.path) {
      var kind = el.dataset.kind, v = kind === 'bool' ? el.checked : kind === 'num' ? (el.value === '' ? 0 : Math.max(0, parseFloat(el.value) || 0)) : el.value;
      setPath(el.dataset.path, v);
      if (el.dataset.path.indexOf('.bom.') > 0 && v === 0) { /* keep zero: harmless */ }
      changed(false);
    } else if (el.id === 'weekinp') { D.week = el.value; save(); }
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target;
    // Deferred: the card is a <label>, and a synchronous re-render would let the label's own click
    // land on the freshly rendered checkbox and untick it.
    if (el.dataset.scen) { scen[el.dataset.scen] = el.checked; setTimeout(function () { compute(); render(true); }, 0); }
    if (el.dataset.path && el.tagName === 'SELECT') { setPath(el.dataset.path, el.value); changed(true); }
  });
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act],[data-tab],#langbtn');
    if (!el) return;
    if (el.id === 'langbtn') { lang = lang === 'ar' ? 'en' : 'ar'; save(); render(true); return; }
    if (el.dataset.tab) { tab = el.dataset.tab; render(true); return; }
    var act = el.dataset.act;
    if (act === 'addprod') {
      var L0 = Object.keys(D.lines)[0];
      D.products.push({ id: 'p' + Date.now().toString(36), name: { en: T.en.newProduct, ar: T.ar.newProduct }, line: L0, cold: false, open: 0, hours: 5, labour: 50, kwh: 30, setup: 1, hold: 0.02, bom: {},
        ch: { retail: { price: 1, demand: 0, min: 0 }, wholesale: { price: 1, demand: 0, min: 0 }, export: { price: 1, demand: 0, min: 0 } } });
      changed(true);
    } else if (act === 'rmprod') { D.products.splice(+el.dataset.i, 1); changed(true); }
    else if (act === 'addmat') {
      var k = 'm' + Date.now().toString(36);
      D.materials[k] = { name: { en: T.en.newMaterial, ar: T.ar.newMaterial }, unit: 'kg', stock: 0, arriving: 0, price: 1, buyMax: 0, imported: false };
      changed(true);
    } else if (act === 'rmmat') { var mk = el.dataset.m; delete D.materials[mk]; D.products.forEach(function (p) { delete p.bom[mk]; }); changed(true); }
    else if (act === 'copy') {
      var box = document.getElementById('exportbox'), msg = document.getElementById('copymsg');
      var done = function () { msg.textContent = t('copied'); };
      var fallback = function () { box.focus(); box.select(); try { document.execCommand('copy'); done(); } catch (e) { } };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(done, fallback); else fallback();
    } else if (act === 'import') {
      var txt = document.getElementById('importbox').value, imsg = document.getElementById('importmsg');
      try {
        var o = JSON.parse(txt);
        if (!o || !Array.isArray(o.products) || !o.materials || !o.lines || !o.cash) throw new Error('shape');
        o.channels = o.channels || E.CHANNELS.slice();
        D = o; isSample = false; save(); compute(); tab = 'decision'; render(true);
      } catch (e) { imsg.textContent = t('badJson'); }
    } else if (act === 'reset') { D = E.sampleData(); isSample = true; save(); compute(); tab = 'decision'; render(true); }
  });

  load(); compute(); render(true);
})();
