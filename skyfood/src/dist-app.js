// Sky Joud distribution desk: the screen. Needs DistEngine (dist-engine.js) and MAP (mapdata.js) loaded first.
(function () {
  'use strict';
  var E = window.DistEngine;
  var KEY = 'skyjoud-dist-v1', LKEY = 'skyjoud-dist-lang';
  var D, lang = 'ar', tab = 'dispatch', isSample = true, scen = {}, R = {}, busy = false;

  var T = {
    en: {
      title: 'Sky Joud Distribution Desk', subtitle: 'Which trucks go where with what, who gets product when it is short, and whom you sell on credit',
      dispatch: 'The dispatch', inputs: 'Inputs', whatif: 'What if', data: 'Data', week: 'Week', langBtn: 'عربي',
      sampleBanner: 'These are example figures: a Damascus depot serving eight regions. Replace them with your real numbers under Inputs.',
      computing: 'Working out the rest…', notProven: 'Best plan found in the time allowed; a plan up to {gap} better may exist.',
      profit: 'Week contribution', profitHint: 'Sales minus cost of goods and freight', trips: 'Trips', km: 'km', freight: 'freight',
      promises: 'Promises kept', filled: 'of all demand filled', bottleneck: 'Real bottleneck', worth: 'One more {unit} is worth {v}', nothingBinds: 'Nothing binds: the market is the limit',
      mapTitle: 'Where the week goes', cases: 'cases', trip1: 'trip', tripsN: 'trips', depot: 'Depot', legendFill: 'Share of demand delivered', noService: 'Not served',
      boardTitle: 'Dispatch board', region: 'Region', load: 'Load', fill: 'Demand filled', revenue: 'Sales', margin: 'After freight', cashIn: 'Cash on delivery', credit: 'On credit',
      cutsTitle: 'Who goes without', cutsHint: 'Demand the plan does not serve, product by product. A red figure is a promise broken; the rest is demand you could not or should not meet this week.',
      avail: 'available', demanded: 'demanded', shipped: 'shipped', noCuts: 'Everyone gets what they asked for.', committed: 'committed',
      fleetTitle: 'The fleet this week', hours: 'h', loadFactor: 'load factor',
      bnTitle: 'What is holding you back', bnHint: 'Each resource was given 10% more and the week re-planned (trips allowed in fractions, for speed). If profit did not move, that resource is not the problem.',
      notLimiting: 'Not limiting this week', perUnit: 'per {unit}', stockOf: '{p} stock', hoursOf: '{v} hours', creditTo: 'Credit to {r}', cash: 'Cash in hand', demand: 'Market demand', hour: 'hour', case1: 'case',
      deptTitle: 'If one department ran the week', deptHint: 'Same fleet, same stock, same limits. Each row follows one instinct; every row is judged by the same economics, including the cost of a broken promise (half the price of each committed case not delivered).',
      balanced: 'Balanced plan (this tool)', salesRow: 'Sales: say yes to every order', fleetRow: 'Fleet: fewest kilometres, promises only', financeRow: 'Finance: cash on delivery only, no credit',
      broken: 'Broken promises', net: 'Profit after promises', vs: 'vs balanced',
      ordersSec: 'Orders by region', price: 'Price / case', demandCol: 'Demand', min: 'Committed',
      routesSec: 'Regions and roads', roundTrip: 'Round trip (h)', kmCol: 'km', fees: 'Road fees / trip', cashShare: 'Paid on delivery (%)', creditLimit: 'Credit allowed this week', govs: 'Map areas (ids)', addRoute: '+ Region',
      fleetSec: 'Fleet', count: 'Trucks', capKg: 'Capacity (kg)', hoursEach: 'Hours / truck / week', fuelLkm: 'Fuel L / km', wearKm: 'Wear / km', coldQ: 'Refrigerated?', addTruck: '+ Truck type',
      depotSec: 'Depot stock', availCol: 'Cases available', cost: 'Cost / case', kg: 'kg / case', addProduct: '+ Product',
      finSec: 'Finance and operations', cashAvail: 'Cash in hand for fuel, fees and drivers', fuelPrice: 'Fuel price / litre', driverHour: 'Driver cost / hour', loadingHours: 'Loading time / trip (h)', currency: 'Currency',
      remove: 'Remove', nameEn: 'Name (English)', nameAr: 'Name (Arabic)', newRoute: 'New region', newTruck: 'New truck type', newProduct: 'New product',
      wiHint: 'Tick what might happen. The week is re-planned with it, and you see what moves.',
      fuel30: 'Fuel costs 30% more', fuel30D: 'Every kilometre costs more. Long routes feel it first.',
      detour: 'Northern road detour', detourD: 'Aleppo and Hama take 60% longer and 40% more kilometres.',
      reeferdown: 'One refrigerated truck down', reeferdownD: 'Cheese can only ride cold, so cold hours become scarce.',
      cheeseshort: 'Plant short on cheese', cheeseshortD: 'Only 60% of the cold cases arrive from the plant.',
      creditfreeze: 'Biggest credit region frozen', creditfreezeD: 'No new credit to the region with the largest credit line. Cash on delivery only.',
      bigorder: 'Big order from the far regions', bigorderD: 'Demand doubles on every route of 9 hours or more, half of it firm.',
      today: 'Today', withScen: 'With what you ticked', change: 'Change', noScen: 'Tick a scenario to see the difference.',
      dataTitle: 'Your data', copy: 'Copy', copied: 'Copied', loadBtn: 'Load', importHint: 'Paste a saved copy here and press Load.', reset: 'Back to example figures',
      badJson: 'That is not a saved copy from this tool.', saved: 'Everything is saved on this device as you type. Copy the text below to move it to another device or to keep a dated copy.',
      howTitle: 'How it decides',
      how1: 'Each region’s orders, each truck type’s hours and capacity, the depot’s stock, every credit line and the cash in hand become one set of rules. Cheese may only ride a refrigerated truck.',
      how2: 'An optimizer finds the week’s dispatch with the highest contribution after freight that breaks none of them. Trips are whole numbers, so a half-empty truck to a far region is a real cost it has to justify.',
      how3: 'Then it asks what each limit costs you, and what Sales, Fleet or Finance instincts alone would have cost the company.',
      how4: 'It does not know what it was not told. A wrong number in, a confident wrong plan out. Keep the numbers honest.',
      unsolved: 'The plan could not be solved with these numbers. Check for an empty or negative field.'
    },
    ar: {
      title: 'مكتب التوزيع – سكاي جود', subtitle: 'أي شاحنة تذهب إلى أين وبماذا، من يحصل على البضاعة حين تنقص، ولمن تبيع بالدين',
      dispatch: 'التوزيع', inputs: 'المدخلات', whatif: 'ماذا لو', data: 'البيانات', week: 'الأسبوع', langBtn: 'English',
      sampleBanner: 'هذه أرقام تجريبية: مستودع في دمشق يخدم ثماني مناطق. استبدلها بأرقامك الحقيقية في تبويب المدخلات.',
      computing: 'جارٍ حساب الباقي…', notProven: 'أفضل خطة وُجدت في الوقت المتاح؛ قد توجد خطة أفضل بما يصل إلى {gap}.',
      profit: 'ربح الأسبوع (المساهمة)', profitHint: 'المبيعات ناقص كلفة البضاعة والنقل', trips: 'رحلات', km: 'كم', freight: 'نقل',
      promises: 'الوعود المنفَّذة', filled: 'من كامل الطلب مُغطّى', bottleneck: 'العائق الحقيقي', worth: 'كل {unit} إضافية تساوي {v}', nothingBinds: 'لا شيء يعيقك: السوق هو الحد',
      mapTitle: 'إلى أين يذهب الأسبوع', cases: 'كرتونة', trip1: 'رحلة', tripsN: 'رحلات', depot: 'المستودع', legendFill: 'نسبة الطلب المُسلَّم', noService: 'غير مخدوم',
      boardTitle: 'لوحة التوزيع', region: 'المنطقة', load: 'الحمولة', fill: 'تغطية الطلب', revenue: 'المبيعات', margin: 'بعد النقل', cashIn: 'نقداً عند التسليم', credit: 'بالدين',
      cutsTitle: 'من يبقى بلا بضاعة', cutsHint: 'طلب لا تخدمه الخطة، منتجاً منتجاً. الرقم الأحمر وعدٌ مكسور؛ الباقي طلب لا تستطيع أو لا ينبغي أن تلبيه هذا الأسبوع.',
      avail: 'متاح', demanded: 'مطلوب', shipped: 'مُرسَل', noCuts: 'الجميع يحصل على ما طلب.', committed: 'ملتزَم به',
      fleetTitle: 'الأسطول هذا الأسبوع', hours: 'س', loadFactor: 'نسبة الحمولة',
      bnTitle: 'ما الذي يعيقك', bnHint: 'أعطينا كل مورد 10% زيادة وأعدنا تخطيط الأسبوع (بسماح رحلات جزئية، للسرعة). إذا لم يتحرك الربح فهذا المورد ليس المشكلة.',
      notLimiting: 'لا يعيقك هذا الأسبوع', perUnit: 'لكل {unit}', stockOf: 'مخزون {p}', hoursOf: 'ساعات {v}', creditTo: 'الدين لمنطقة {r}', cash: 'النقد المتاح', demand: 'طلب السوق', hour: 'ساعة', case1: 'كرتونة',
      deptTitle: 'لو أدار قسم واحد الأسبوع', deptHint: 'نفس الأسطول ونفس المخزون ونفس الحدود. كل سطر يتبع غريزة واحدة، وكل الأسطر تُحكم بنفس الحساب، بما فيه ثمن الوعد المكسور (نصف سعر كل كرتونة ملتزَم بها ولم تُسلَّم).',
      balanced: 'الخطة المتوازنة (هذه الأداة)', salesRow: 'المبيعات: نعم لكل طلب', fleetRow: 'الأسطول: أقل كيلومترات، الوعود فقط', financeRow: 'المالية: نقداً عند التسليم فقط، بلا دين',
      broken: 'وعود مكسورة', net: 'الربح بعد الوعود', vs: 'مقابل المتوازنة',
      ordersSec: 'الطلبات حسب المنطقة', price: 'السعر / كرتونة', demandCol: 'الطلب', min: 'ملتزَم به',
      routesSec: 'المناطق والطرق', roundTrip: 'ذهاب وإياب (س)', kmCol: 'كم', fees: 'رسوم الطريق / رحلة', cashShare: 'يُدفع عند التسليم (%)', creditLimit: 'الدين المسموح هذا الأسبوع', govs: 'مناطق الخريطة (معرّفات)', addRoute: '+ منطقة',
      fleetSec: 'الأسطول', count: 'عدد الشاحنات', capKg: 'الحمولة (كغ)', hoursEach: 'ساعات / شاحنة / أسبوع', fuelLkm: 'وقود ل / كم', wearKm: 'استهلاك / كم', coldQ: 'مبرّدة؟', addTruck: '+ نوع شاحنة',
      depotSec: 'مخزون المستودع', availCol: 'الكراتين المتاحة', cost: 'الكلفة / كرتونة', kg: 'كغ / كرتونة', addProduct: '+ منتج',
      finSec: 'المالية والتشغيل', cashAvail: 'النقد المتاح للوقود والرسوم والسائقين', fuelPrice: 'سعر ليتر الوقود', driverHour: 'كلفة السائق / ساعة', loadingHours: 'وقت التحميل / رحلة (س)', currency: 'العملة',
      remove: 'حذف', nameEn: 'الاسم (إنكليزي)', nameAr: 'الاسم (عربي)', newRoute: 'منطقة جديدة', newTruck: 'نوع شاحنة جديد', newProduct: 'منتج جديد',
      wiHint: 'اختر ما قد يحدث. يُعاد تخطيط الأسبوع معه وترى ما الذي تحرّك.',
      fuel30: 'الوقود يغلو 30%', fuel30D: 'كل كيلومتر يكلف أكثر. الطرق البعيدة تشعر به أولاً.',
      detour: 'تحويلة على الطريق الشمالي', detourD: 'حلب وحماة تأخذان وقتاً أطول بـ60% وكيلومترات أكثر بـ40%.',
      reeferdown: 'شاحنة مبرّدة معطّلة', reeferdownD: 'الجبنة لا تركب إلا مبرّدة، فتصبح ساعات التبريد نادرة.',
      cheeseshort: 'المعمل ينقصه جبنة', cheeseshortD: 'يصل 60% فقط من الكراتين المبرّدة من المعمل.',
      creditfreeze: 'تجميد أكبر منطقة دين', creditfreezeD: 'لا دين جديد للمنطقة ذات أكبر سقف دين. نقداً عند التسليم فقط.',
      bigorder: 'طلبية كبيرة من المناطق البعيدة', bigorderD: 'الطلب يتضاعف على كل طريق 9 ساعات فأكثر، ونصفه ثابت.',
      today: 'الآن', withScen: 'مع ما اخترته', change: 'التغيير', noScen: 'اختر سيناريو لترى الفرق.',
      dataTitle: 'بياناتك', copy: 'نسخ', copied: 'نُسخ', loadBtn: 'تحميل', importHint: 'الصق نسخة محفوظة هنا واضغط تحميل.', reset: 'العودة إلى الأرقام التجريبية',
      badJson: 'هذه ليست نسخة محفوظة من هذه الأداة.', saved: 'كل شيء يُحفظ على هذا الجهاز أثناء الكتابة. انسخ النص أدناه لنقله إلى جهاز آخر أو للاحتفاظ بنسخة مؤرَّخة.',
      howTitle: 'كيف تقرر',
      how1: 'طلبات كل منطقة، وساعات وحمولة كل نوع شاحنة، ومخزون المستودع، وكل سقف دين، والنقد المتاح تصبح مجموعة قواعد واحدة. الجبنة لا تركب إلا شاحنة مبرّدة.',
      how2: 'مُحسِّن رياضي يجد توزيع الأسبوع ذا أعلى ربح بعد النقل دون أن يخالف أي قاعدة. الرحلات أعداد صحيحة، فالشاحنة نصف الفارغة إلى منطقة بعيدة كلفة حقيقية عليه أن يبرّرها.',
      how3: 'ثم تسأل: ما الذي يكلفك كل حد؟ وماذا كانت ستكلف الشركة غريزة المبيعات أو الأسطول أو المالية وحدها؟',
      how4: 'الأداة لا تعرف ما لم يُقال لها. رقم خاطئ يدخل، خطة خاطئة وواثقة تخرج. أبقِ الأرقام صادقة.',
      unsolved: 'تعذّر حلّ الخطة بهذه الأرقام. تحقق من حقل فارغ أو سالب.'
    }
  };
  function t(k, vars) { var s = T[lang][k] !== undefined ? T[lang][k] : (T.en[k] !== undefined ? T.en[k] : k); if (vars) for (var v in vars) s = s.split('{' + v + '}').join(vars[v]); return s; }
  function nm(o) { return o ? (o[lang] || o.en || o.ar || '') : ''; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n, dec) { if (!isFinite(n)) return '–'; return Number(n).toLocaleString('en-US', { maximumFractionDigits: dec || 0, minimumFractionDigits: dec || 0 }); }
  function money(n, dec) { return fmt(n, dec) + ' ' + esc(D.currency || ''); }
  function pct(x) { return fmt(x * 100) + '%'; }
  function signed(n, dec) { var s = fmt(Math.abs(n), dec); return n > 1e-6 ? '+' + s : n < -1e-6 ? '−' + s : s; }
  function bar(v, max, cls) { var w = max > 0 ? Math.min(100, Math.max(0, v / max * 100)) : 0; return '<div class="bar ' + (cls || '') + '"><span style="width:' + w.toFixed(1) + '%"></span></div>'; }
  function tone(ratio) { return ratio > 0.98 ? 'bad' : ratio > 0.85 ? 'warn' : 'good'; }
  function fillTone(f) { return f > 0.9 ? 'good' : f > 0.5 ? 'warn' : 'bad'; }
  function byId(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }

  // ------------------------------------------------------------------ state
  function load() {
    try { var s = localStorage.getItem(KEY); if (s) { var o = JSON.parse(s); if (o && o.data && o.data.routes) { D = o.data; isSample = !!o.sample; } } } catch (e) { }
    try { lang = localStorage.getItem(LKEY) || lang; } catch (e) { }
    if (!D) { D = E.sampleData(); isSample = true; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ data: D, sample: isSample })); localStorage.setItem(LKEY, lang); } catch (e) { } }
  function activeScen() { return Object.keys(scen).filter(function (k) { return scen[k]; }); }
  var gen = 0;
  function compute() {
    var my = ++gen;
    R = { base: E.solve(D, 'balanced') };
    busy = true;
    render(true);
    setTimeout(function () {
      if (my !== gen) return;
      if (R.base.status === 'optimal') {
        R.bn = E.bottlenecks(D);
        R.dp = E.departmentPlans(D);
        var keys = activeScen();
        if (keys.length) { var d2 = E.applyScenarios(D, keys); R.scen = E.solve(d2, 'balanced'); R.scenBn = R.scen.status === 'optimal' ? E.bottlenecks(d2) : null; }
      }
      busy = false;
      render(true);
    }, 30);
  }
  var timer = null;
  function changed(structural) {
    isSample = false; save();
    clearTimeout(timer);
    timer = setTimeout(function () { compute(); }, structural ? 0 : 350);
    if (structural) render('now');
  }

  // ------------------------------------------------------------------ names for resources
  function resName(b) {
    if (b.kind === 'truck') return t('hoursOf', { v: nm(D.trucks[b.key].name) });
    if (b.kind === 'product') { var p = byId(D.products, b.key); return t('stockOf', { p: nm(p && p.name) }); }
    if (b.kind === 'credit') { var r = byId(D.routes, b.key); return t('creditTo', { r: nm(r && r.name) }); }
    return t(b.key);
  }
  function unitName(u) { return u === 'h' ? t('hour') : u === 'case' ? t('case1') : esc(u); }
  function tripsText(o) {
    var parts = [];
    for (var v in o.trips) if (o.trips[v] > 0.5) parts.push(fmt(o.trips[v]) + ' ' + nm(D.trucks[v].name));
    return parts.join(' · ') || '–';
  }

  // ------------------------------------------------------------------ map
  function mapSvg(b) {
    if (typeof MAP === 'undefined') return '';
    var routeOf = {};
    D.routes.forEach(function (r) { (r.govs || []).forEach(function (g) { routeOf[g] = r.id; }); });
    var h = '<svg viewBox="0 0 ' + MAP.W + ' ' + MAP.H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(t('mapTitle')) + '">';
    var ids = Object.keys(MAP.paths).filter(function (g) { return g !== 'damascus'; }).concat(['damascus']);
    ids.forEach(function (g) {
      var rid = routeOf[g], o = rid ? byId(b.routes, rid) : null, r = rid ? byId(D.routes, rid) : null;
      var fill = 'var(--line)', op = 1, title = g;
      if (o) { var tn = fillTone(o.fill); fill = 'var(--' + tn + ')'; op = o.casesTotal > 0.5 ? 0.25 + 0.65 * Math.min(1, o.fill) : 0.12; title = nm(r.name) + ': ' + fmt(o.casesTotal) + ' ' + t('cases') + ', ' + pct(o.fill); }
      h += '<path d="' + MAP.paths[g] + '" fill="' + fill + '" fill-opacity="' + op.toFixed(2) + '"><title>' + esc(title) + '</title></path>';
    });
    D.routes.forEach(function (r) {
      var gs = (r.govs || []).filter(function (g) { return MAP.cent[g]; });
      if (!gs.length) return;
      var x = 0, y = 0; gs.forEach(function (g) { x += MAP.cent[g][0]; y += MAP.cent[g][1]; }); x /= gs.length; y /= gs.length;
      if (r.id === 'dam' || (gs.length === 1 && gs[0] === 'damascus')) { x -= 40; y += 28; }
      var o = byId(b.routes, r.id);
      h += '<text x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '">' + (o && o.casesTotal > 0.5 ? fmt(o.casesTotal) : '–') + '</text>';
      h += '<text class="sub" x="' + x.toFixed(0) + '" y="' + (y + 16).toFixed(0) + '">' + (o && o.tripsTotal > 0.5 ? fmt(o.tripsTotal) + ' ' + (o.tripsTotal > 1.5 ? t('tripsN') : t('trip1')) : esc(t('noService'))) + '</text>';
    });
    if (MAP.cent.damascus) h += '<circle cx="' + MAP.cent.damascus[0] + '" cy="' + MAP.cent.damascus[1] + '" r="6" fill="var(--fg)" stroke="var(--card)" stroke-width="2"><title>' + esc(t('depot')) + '</title></circle>';
    h += '</svg>';
    h += '<div class="legend"><span>' + esc(t('legendFill')) + ':</span><span><i style="background:var(--good)"></i>&gt; 90%</span><span><i style="background:var(--warn)"></i>50–90%</span><span><i style="background:var(--bad)"></i>&lt; 50%</span><span><i style="background:var(--line)"></i>' + esc(t('noService')) + '</span><span>● ' + esc(t('depot')) + '</span></div>';
    return h;
  }

  // ------------------------------------------------------------------ views
  function tile(label, value, sub, barHtml) { return '<div class="tile"><div class="label">' + esc(label) + '</div><div class="value">' + value + '</div>' + (barHtml || '') + '<div class="sub">' + sub + '</div></div>'; }
  function viewDispatch() {
    var b = R.base, h = '';
    if (isSample) h += '<div class="banner">' + esc(t('sampleBanner')) + '</div>';
    if (!b || b.status !== 'optimal') return h + '<div class="banner bad">' + esc(t('unsolved')) + '</div>';
    var top = R.bn && R.bn.length && R.bn[0].tight ? R.bn[0] : null;
    h += '<section class="tiles">';
    h += tile(t('profit'), money(b.profit), t('profitHint'));
    h += tile(t('trips'), fmt(b.trips), fmt(b.km) + ' ' + t('km') + ' · ' + money(b.freight) + ' ' + t('freight'));
    h += tile(t('promises'), pct(b.service), pct(b.fill) + ' ' + t('filled'), bar(b.service, 1, b.service > 0.999 ? 'good' : b.service > 0.9 ? 'warn' : 'bad'));
    h += tile(t('bottleneck'), busy ? '<span class="muted">…</span>' : (top ? esc(resName(top)) : esc(t('nothingBinds'))), busy ? esc(t('computing')) : (top ? esc(t('worth', { unit: unitName(top.unit), v: money(top.value, top.value < 10 ? 2 : 0) })) : ''));
    h += '</section>';
    if (!b.proven && b.bound > b.objective + 1) h += '<p class="note">' + esc(t('notProven', { gap: money(b.bound - b.objective) })) + '</p>';

    h += '<section><h2>' + esc(t('mapTitle')) + '</h2><div class="map">' + mapSvg(b) + '</div></section>';

    // Dispatch board
    h += '<section><h2>' + esc(t('boardTitle')) + '</h2><div class="scroll"><table class="plan"><thead><tr><th>' + esc(t('region')) + '</th><th>' + esc(t('trips')) + '</th><th class="num">' + esc(t('cases')) + '</th><th>' + esc(t('load')) + '</th><th>' + esc(t('fill')) + '</th><th class="num">' + esc(t('revenue')) + '</th><th class="num">' + esc(t('freight')) + '</th><th class="num">' + esc(t('margin')) + '</th><th class="num">' + esc(t('cashIn')) + '</th><th class="num">' + esc(t('credit')) + '</th></tr></thead><tbody>';
    b.routes.forEach(function (o) {
      var r = byId(D.routes, o.id);
      var casesList = D.products.filter(function (p) { return o.cases[p.id] > 0.5; }).map(function (p) { return fmt(o.cases[p.id]) + ' ' + nm(p.name).split(' (')[0]; }).join(' · ');
      h += '<tr' + (o.tripsTotal < 0.5 ? ' class="muted"' : '') + '><td><b>' + esc(nm(r.name)) + '</b><div class="muted small">' + fmt(r.hours) + ' ' + t('hours') + ' · ' + fmt(r.km) + ' ' + t('km') + '</div></td>' +
        '<td>' + esc(tripsText(o)) + '</td><td class="num strong">' + fmt(o.casesTotal) + '<div class="muted small" style="white-space:normal;min-width:10rem">' + esc(casesList) + '</div></td>' +
        '<td class="w">' + bar(o.loadFactor, 1, o.loadFactor > 0.6 ? 'good' : 'warn') + '<span class="small">' + (o.tripsTotal > 0.5 ? pct(o.loadFactor) + ' · ' + fmt(o.kg) + ' kg' : '') + '</span></td>' +
        '<td class="w">' + bar(o.fill, 1, fillTone(o.fill)) + '<span class="small">' + pct(o.fill) + (o.short > 0.5 ? ' <b class="bad-t">−' + fmt(o.short) + ' ' + esc(t('committed')) + '</b>' : '') + '</span></td>' +
        '<td class="num">' + money(o.revenue) + '</td><td class="num">' + money(o.freight) + '</td><td class="num strong">' + money(o.margin) + '</td><td class="num">' + money(o.cashIn) + '</td><td class="num">' + money(o.credit) + '</td></tr>';
    });
    h += '</tbody></table></div></section>';

    // Who goes without
    var cutsP = b.products.filter(function (p) { return p.cuts.length; });
    h += '<section><h2>' + esc(t('cutsTitle')) + '</h2><p class="muted">' + esc(t('cutsHint')) + '</p>';
    if (!cutsP.length) h += '<p>' + esc(t('noCuts')) + '</p>';
    h += '<div class="cuts">';
    cutsP.forEach(function (pp) {
      var p = byId(D.products, pp.id);
      h += '<div class="cut"><b>' + esc(nm(p.name)) + '</b><div class="small muted">' + fmt(pp.avail) + ' ' + t('avail') + ' · ' + fmt(pp.demand) + ' ' + t('demanded') + ' · ' + fmt(pp.shipped) + ' ' + t('shipped') + '</div>' + bar(pp.shipped, pp.demand, fillTone(pp.demand > 0 ? pp.shipped / pp.demand : 1)) + '<ul>';
      pp.cuts.forEach(function (c) { var r = byId(D.routes, c.route); h += '<li>' + esc(nm(r.name)) + ': −' + fmt(c.cut) + (c.committed > 0.5 ? ' <b class="bad-t">(' + fmt(c.committed) + ' ' + esc(t('committed')) + ')</b>' : '') + '</li>'; });
      h += '</ul></div>';
    });
    h += '</div></section>';

    // Fleet
    h += '<section><h2>' + esc(t('fleetTitle')) + '</h2><div class="ops">';
    for (var v in b.trucks) {
      var tk = b.trucks[v], lf = tk.kgCap > 0 ? tk.kg / tk.kgCap : 0;
      h += '<div class="opsrow"><div class="opsname">' + esc(nm(D.trucks[v].name)) + ' <span class="muted small">× ' + fmt(D.trucks[v].count) + '</span></div>' + bar(tk.hours, tk.cap, tone(tk.hours / Math.max(1, tk.cap))) + '<div class="opstext small">' + fmt(tk.hours) + ' / ' + fmt(tk.cap) + ' ' + t('hours') + ' · ' + fmt(tk.trips) + ' ' + t('tripsN') + (tk.trips > 0.5 ? ' · ' + pct(lf) + ' ' + t('loadFactor') : '') + '</div></div>';
    }
    h += '</div></section>';

    // Bottlenecks
    h += '<section><h2>' + esc(t('bnTitle')) + '</h2><p class="muted">' + esc(t('bnHint')) + '</p>';
    if (busy || !R.bn) h += '<p class="muted">' + esc(t('computing')) + '</p>';
    else {
      var tight = R.bn.filter(function (x) { return x.tight; }), loose = R.bn.filter(function (x) { return !x.tight; }), maxGain = tight.length ? tight[0].gain : 1;
      h += '<div class="bn">';
      tight.forEach(function (x, i) { h += '<div class="bnrow' + (i === 0 ? ' first' : '') + '"><div class="bnname">' + esc(resName(x)) + '</div>' + bar(x.gain, maxGain, i === 0 ? 'bad' : 'warn') + '<div class="bnval">' + money(x.value, x.value < 10 ? 2 : 0) + ' <span class="muted small">' + esc(t('perUnit', { unit: unitName(x.unit) })) + '</span></div></div>'; });
      if (!tight.length) h += '<p>' + esc(t('nothingBinds')) + '</p>';
      if (loose.length) h += '<p class="muted small">' + esc(t('notLimiting')) + ': ' + loose.map(function (x) { return esc(resName(x)); }).join(' · ') + '</p>';
      h += '</div>';
    }
    h += '</section>';

    // Departments
    h += '<section><h2>' + esc(t('deptTitle')) + '</h2><p class="muted">' + esc(t('deptHint')) + '</p>';
    if (busy || !R.dp) h += '<p class="muted">' + esc(t('computing')) + '</p>';
    else {
      var rows = [['balanced', t('balanced')], ['sales', t('salesRow')], ['fleet', t('fleetRow')], ['finance', t('financeRow')]], base = R.dp.balanced;
      h += '<div class="scroll"><table class="cmp"><thead><tr><th></th><th class="num">' + esc(t('profit')) + '</th><th class="num">' + esc(t('broken')) + '</th><th class="num">' + esc(t('net')) + '</th><th class="num">' + esc(t('vs')) + '</th><th class="num">' + esc(t('revenue')) + '</th><th class="num">' + esc(t('km')) + '</th><th class="num">' + esc(t('trips')) + '</th><th class="num">' + esc(t('cashIn')) + '</th><th class="num">' + esc(t('credit')) + '</th><th class="num">' + esc(t('promises')) + '</th></tr></thead><tbody>';
      rows.forEach(function (rw) {
        var p = R.dp[rw[0]]; if (!p || p.status !== 'optimal') return;
        var diff = p.score - base.score;
        h += '<tr class="' + (rw[0] === 'balanced' ? 'hl' : '') + '"><td>' + esc(rw[1]) + '</td><td class="num">' + money(p.profit) + '</td><td class="num">' + (p.penalty > 0.5 ? '−' + money(p.penalty) : '–') + '</td><td class="num strong">' + money(p.score) + '</td><td class="num ' + (diff < -0.5 ? 'bad-t' : diff > 0.5 ? 'good-t' : '') + '">' + (rw[0] === 'balanced' ? '' : signed(diff) + ' ' + esc(D.currency)) + '</td><td class="num">' + money(p.revenue) + '</td><td class="num">' + fmt(p.km) + '</td><td class="num">' + fmt(p.trips) + '</td><td class="num">' + money(p.cashIn) + '</td><td class="num">' + money(p.credit) + '</td><td class="num">' + pct(p.service) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</section>';
    return h;
  }

  function inp(path, val, opts) {
    opts = opts || {};
    var id = 'f_' + path.replace(/[^a-zA-Z0-9]/g, '_');
    if (opts.type === 'checkbox') return '<input id="' + id + '" type="checkbox" data-path="' + esc(path) + '" data-kind="bool"' + (val ? ' checked' : '') + '>';
    if (opts.type === 'text') return '<input id="' + id + '" type="text" data-path="' + esc(path) + '" data-kind="text" value="' + esc(val) + '"' + (opts.wide ? ' style="width:14rem"' : '') + '>';
    if (opts.type === 'pct') return '<input id="' + id + '" type="number" inputmode="decimal" step="1" min="0" max="100" data-path="' + esc(path) + '" data-kind="pct" value="' + esc(Math.round(val * 100)) + '">';
    if (opts.type === 'list') return '<input id="' + id + '" type="text" data-path="' + esc(path) + '" data-kind="list" value="' + esc((val || []).join(', ')) + '" style="width:12rem">';
    return '<input id="' + id + '" type="number" inputmode="decimal" step="' + (opts.step || 'any') + '" min="0" data-path="' + esc(path) + '" data-kind="num" value="' + esc(val) + '">';
  }
  function field(label, html) { return '<label class="field"><span>' + esc(label) + '</span>' + html + '</label>'; }

  function viewInputs() {
    var h = '', V = Object.keys(D.trucks);
    // Orders by region
    h += '<details open><summary>' + esc(t('ordersSec')) + '</summary>';
    D.routes.forEach(function (r, j) {
      h += '<h3>' + esc(nm(r.name)) + '</h3><div class="scroll"><table class="edit"><thead><tr><th>' + esc(t('region')) + '</th><th>' + esc(t('price')) + '</th><th>' + esc(t('demandCol')) + '</th><th>' + esc(t('min')) + '</th></tr></thead><tbody>';
      D.products.forEach(function (p) {
        if (!r.d[p.id]) r.d[p.id] = { price: p.cost * 1.3, demand: 0, min: 0 };
        var b = 'routes.' + j + '.d.' + p.id + '.';
        h += '<tr><td>' + esc(nm(p.name)) + '</td><td>' + inp(b + 'price', r.d[p.id].price, { step: '0.1' }) + '</td><td>' + inp(b + 'demand', r.d[p.id].demand) + '</td><td>' + inp(b + 'min', r.d[p.id].min) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    });
    h += '</details>';
    // Routes
    h += '<details><summary>' + esc(t('routesSec')) + '</summary><div class="scroll"><table class="edit"><thead><tr><th>' + esc(t('region')) + '</th><th>' + esc(t('roundTrip')) + '</th><th>' + esc(t('kmCol')) + '</th><th>' + esc(t('fees')) + '</th><th>' + esc(t('cashShare')) + '</th><th>' + esc(t('creditLimit')) + '</th><th>' + esc(t('govs')) + '</th><th>' + esc(t('nameEn')) + '</th><th>' + esc(t('nameAr')) + '</th><th></th></tr></thead><tbody>';
    D.routes.forEach(function (r, j) {
      var b = 'routes.' + j + '.';
      h += '<tr><td>' + esc(nm(r.name)) + '</td><td>' + inp(b + 'hours', r.hours, { step: '0.5' }) + '</td><td>' + inp(b + 'km', r.km) + '</td><td>' + inp(b + 'fees', r.fees || 0) + '</td><td>' + inp(b + 'cashShare', r.cashShare, { type: 'pct' }) + '</td><td>' + inp(b + 'creditLimit', r.creditLimit) + '</td><td>' + inp(b + 'govs', r.govs, { type: 'list' }) + '</td><td>' + inp(b + 'name.en', r.name.en, { type: 'text' }) + '</td><td>' + inp(b + 'name.ar', r.name.ar, { type: 'text' }) + '</td><td><button class="x" data-act="rmroute" data-i="' + j + '" title="' + esc(t('remove')) + '">×</button></td></tr>';
    });
    h += '</tbody></table></div><p class="muted small">' + (typeof MAP !== 'undefined' ? Object.keys(MAP.paths).join(', ') : '') + '</p><p><button data-act="addroute">' + esc(t('addRoute')) + '</button></p></details>';
    // Fleet
    h += '<details><summary>' + esc(t('fleetSec')) + '</summary><div class="scroll"><table class="edit"><thead><tr><th></th><th>' + esc(t('count')) + '</th><th>' + esc(t('capKg')) + '</th><th>' + esc(t('hoursEach')) + '</th><th>' + esc(t('fuelLkm')) + '</th><th>' + esc(t('wearKm')) + '</th><th>' + esc(t('coldQ')) + '</th><th>' + esc(t('nameEn')) + '</th><th>' + esc(t('nameAr')) + '</th><th></th></tr></thead><tbody>';
    V.forEach(function (v) {
      var k = D.trucks[v], b = 'trucks.' + v + '.';
      h += '<tr><td>' + esc(nm(k.name)) + '</td><td>' + inp(b + 'count', k.count, { step: '1' }) + '</td><td>' + inp(b + 'capKg', k.capKg) + '</td><td>' + inp(b + 'hoursEach', k.hoursEach) + '</td><td>' + inp(b + 'fuelLkm', k.fuelLkm, { step: '0.01' }) + '</td><td>' + inp(b + 'wearKm', k.wearKm, { step: '0.01' }) + '</td><td class="c">' + inp(b + 'cold', k.cold, { type: 'checkbox' }) + '</td><td>' + inp(b + 'name.en', k.name.en, { type: 'text' }) + '</td><td>' + inp(b + 'name.ar', k.name.ar, { type: 'text' }) + '</td><td><button class="x" data-act="rmtruck" data-v="' + esc(v) + '" title="' + esc(t('remove')) + '">×</button></td></tr>';
    });
    h += '</tbody></table></div><p><button data-act="addtruck">' + esc(t('addTruck')) + '</button></p></details>';
    // Depot
    h += '<details><summary>' + esc(t('depotSec')) + '</summary><div class="scroll"><table class="edit"><thead><tr><th></th><th>' + esc(t('availCol')) + '</th><th>' + esc(t('cost')) + '</th><th>' + esc(t('kg')) + '</th><th>' + esc(t('coldQ')) + '</th><th>' + esc(t('nameEn')) + '</th><th>' + esc(t('nameAr')) + '</th><th></th></tr></thead><tbody>';
    D.products.forEach(function (p, i) {
      var b = 'products.' + i + '.';
      h += '<tr><td>' + esc(nm(p.name)) + '</td><td>' + inp(b + 'avail', p.avail) + '</td><td>' + inp(b + 'cost', p.cost, { step: '0.1' }) + '</td><td>' + inp(b + 'kg', p.kg, { step: '0.1' }) + '</td><td class="c">' + inp(b + 'cold', p.cold, { type: 'checkbox' }) + '</td><td>' + inp(b + 'name.en', p.name.en, { type: 'text' }) + '</td><td>' + inp(b + 'name.ar', p.name.ar, { type: 'text' }) + '</td><td><button class="x" data-act="rmprod" data-i="' + i + '" title="' + esc(t('remove')) + '">×</button></td></tr>';
    });
    h += '</tbody></table></div><p><button data-act="addprod">' + esc(t('addProduct')) + '</button></p></details>';
    // Finance & ops
    h += '<details><summary>' + esc(t('finSec')) + '</summary><div class="fields">' + field(t('cashAvail'), inp('cash.available', D.cash.available)) + field(t('fuelPrice'), inp('ops.fuelPrice', D.ops.fuelPrice, { step: '0.01' })) + field(t('driverHour'), inp('ops.driverHour', D.ops.driverHour, { step: '0.1' })) + field(t('loadingHours'), inp('ops.loadingHours', D.ops.loadingHours, { step: '0.5' })) + field(t('currency'), inp('currency', D.currency, { type: 'text' })) + '</div></details>';
    return h;
  }

  function viewWhatIf() {
    var h = '<p class="muted">' + esc(t('wiHint')) + '</p><div class="scen">';
    Object.keys(E.SCENARIOS).forEach(function (k) { h += '<label class="scenrow' + (scen[k] ? ' on' : '') + '"><input type="checkbox" data-scen="' + k + '"' + (scen[k] ? ' checked' : '') + '><div><b>' + esc(t(k)) + '</b><div class="muted small">' + esc(t(k + 'D')) + '</div></div></label>'; });
    h += '</div>';
    var a = R.base, b = R.scen;
    if (!activeScen().length) return h + '<p class="muted">' + esc(t('noScen')) + '</p>';
    if (busy || !b) return h + '<p class="muted">' + esc(t('computing')) + '</p>';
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
    h += row(t('freight'), a.freight, b.freight, function (v) { return money(v); }, true);
    h += row(t('broken'), a.shortUnits, b.shortUnits, function (v) { return fmt(v); }, true);
    h += row(t('trips'), a.trips, b.trips, function (v) { return fmt(v); }, true);
    h += row(t('km'), a.km, b.km, function (v) { return fmt(v); }, true);
    h += row(t('cashIn'), a.cashIn, b.cashIn, function (v) { return money(v); });
    h += row(t('credit'), a.credit, b.credit, function (v) { return money(v); }, true);
    h += '<tr><td>' + esc(t('bottleneck')) + '</td><td class="num">' + esc(topA) + '</td><td class="num strong">' + esc(topB) + '</td><td></td></tr>';
    h += '</tbody></table></div>';
    h += '<h3>' + esc(t('boardTitle')) + '</h3><div class="scroll"><table class="cmp"><thead><tr><th>' + esc(t('region')) + '</th><th class="num">' + esc(t('today')) + '</th><th class="num">' + esc(t('withScen')) + '</th><th class="num">' + esc(t('change')) + '</th></tr></thead><tbody>';
    a.routes.forEach(function (ra) { var rb = byId(b.routes, ra.id); if (rb) h += row(nm(byId(D.routes, ra.id).name) + ' (' + t('cases') + ')', ra.casesTotal, rb.casesTotal, function (v) { return fmt(v); }); });
    h += '</tbody></table></div>';
    return h;
  }

  function viewData() {
    var h = '<p class="muted">' + esc(t('saved')) + '</p>';
    h += '<p><button data-act="copy">' + esc(t('copy')) + '</button> <span id="copymsg" class="muted small"></span></p>';
    h += '<textarea id="exportbox" readonly spellcheck="false">' + esc(JSON.stringify(D, null, 1)) + '</textarea>';
    h += '<p class="muted">' + esc(t('importHint')) + '</p><textarea id="importbox" spellcheck="false" placeholder="{ ... }"></textarea>';
    h += '<p><button data-act="import">' + esc(t('loadBtn')) + '</button> <button class="ghost" data-act="reset">' + esc(t('reset')) + '</button> <span id="importmsg" class="small bad-t"></span></p>';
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
    ['dispatch', 'inputs', 'whatif', 'data'].forEach(function (k) { var el = $('tab-' + k); el.textContent = t(k); el.classList.toggle('on', tab === k); el.setAttribute('aria-selected', tab === k ? 'true' : 'false'); });
    var view = $('view');
    if (tab === 'inputs' && structural === false && view.dataset.view === 'inputs') return;
    var ae = document.activeElement;
    if (tab === 'inputs' && view.dataset.view === 'inputs' && structural !== 'now' && ae && view.contains(ae) && ae.matches('input,select,textarea')) return;   // never yank focus from a field
    var wasOpen = view.dataset.view === tab ? Array.prototype.map.call(view.querySelectorAll('details'), function (d) { return d.open; }) : null;
    view.dataset.view = tab;
    view.innerHTML = tab === 'dispatch' ? viewDispatch() : tab === 'inputs' ? viewInputs() : tab === 'whatif' ? viewWhatIf() : viewData();
    if (wasOpen) Array.prototype.forEach.call(view.querySelectorAll('details'), function (d, i) { if (wasOpen[i] !== undefined) d.open = wasOpen[i]; });
  }

  // ------------------------------------------------------------------ events
  function setPath(path, value) { var parts = path.split('.'), o = D; for (var i = 0; i < parts.length - 1; i++) { if (o[parts[i]] === undefined) o[parts[i]] = {}; o = o[parts[i]]; } o[parts[parts.length - 1]] = value; }
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (el.dataset.path) {
      var kind = el.dataset.kind, v;
      if (kind === 'bool') v = el.checked;
      else if (kind === 'num') v = el.value === '' ? 0 : Math.max(0, parseFloat(el.value) || 0);
      else if (kind === 'pct') v = Math.min(1, Math.max(0, (parseFloat(el.value) || 0) / 100));
      else if (kind === 'list') v = el.value.split(/[,\s]+/).map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
      else v = el.value;
      setPath(el.dataset.path, v);
      changed(false);
    } else if (el.id === 'weekinp') { D.week = el.value; save(); }
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el.dataset.scen) { scen[el.dataset.scen] = el.checked; setTimeout(function () { compute(); }, 0); }
  });
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act],[data-tab],#langbtn');
    if (!el) return;
    if (el.id === 'langbtn') { lang = lang === 'ar' ? 'en' : 'ar'; save(); render(true); return; }
    if (el.dataset.tab) { tab = el.dataset.tab; render(true); return; }
    var act = el.dataset.act, k;
    if (act === 'addroute') { D.routes.push({ id: 'r' + Date.now().toString(36), name: { en: T.en.newRoute, ar: T.ar.newRoute }, govs: [], hours: 4, km: 150, fees: 0, cashShare: 0.5, creditLimit: 0, d: {} }); changed(true); }
    else if (act === 'rmroute') { D.routes.splice(+el.dataset.i, 1); changed(true); }
    else if (act === 'addtruck') { k = 'v' + Date.now().toString(36); D.trucks[k] = { name: { en: T.en.newTruck, ar: T.ar.newTruck }, cold: false, count: 1, capKg: 4000, hoursEach: 50, fuelLkm: 0.18, wearKm: 0.06 }; changed(true); }
    else if (act === 'rmtruck') { delete D.trucks[el.dataset.v]; changed(true); }
    else if (act === 'addprod') { D.products.push({ id: 'p' + Date.now().toString(36), name: { en: T.en.newProduct, ar: T.ar.newProduct }, cold: false, kg: 10, cost: 10, avail: 0 }); changed(true); }
    else if (act === 'rmprod') { var pid = D.products[+el.dataset.i].id; D.products.splice(+el.dataset.i, 1); D.routes.forEach(function (r) { delete r.d[pid]; }); changed(true); }
    else if (act === 'copy') {
      var box = document.getElementById('exportbox'), msg = document.getElementById('copymsg');
      var done = function () { msg.textContent = t('copied'); };
      var fallback = function () { box.focus(); box.select(); try { document.execCommand('copy'); done(); } catch (e) { } };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(done, fallback); else fallback();
    } else if (act === 'import') {
      var txt = document.getElementById('importbox').value, imsg = document.getElementById('importmsg');
      try {
        var o = JSON.parse(txt);
        if (!o || !Array.isArray(o.products) || !Array.isArray(o.routes) || !o.trucks || !o.cash || !o.ops) throw new Error('shape');
        D = o; isSample = false; save(); tab = 'dispatch'; compute();
      } catch (e) { imsg.textContent = t('badJson'); }
    } else if (act === 'reset') { D = E.sampleData(); isSample = true; save(); tab = 'dispatch'; compute(); }
  });

  load(); compute();
})();
