// Sky Control Room: the screen. Needs SCHEMA, MODEL, IMPORT, STORE, MAP and (optionally) SKY_WORKER_SRC.
(function () {
  'use strict';
  var S = window.SCHEMA, M = window.MODEL, I = window.IMPORT, ST = window.STORE;
  var state = { lang: 'ar', role: 'gm', tab: 'home', week: '', base: null, handins: {}, overrides: [], isSample: true, updatedAt: 0, applied: {} };
  var drafts = {}, R = {}, scen = {}, previews = {}, cloud = { on: false, canEdit: false, uid: null, names: {} }, ui = { open: {}, busyMsg: '' };

  // ------------------------------------------------------------------ text
  var T = {
    en: {
      title: 'Sky Control Room', subtitle: 'The whole company, one week, one plan', week: 'Week', iam: 'I am', langBtn: 'عربي',
      home: 'This week', details: 'Make & ship', money: 'Money', whatif: 'What if', depts: 'Departments', data: 'Data',
      sample: 'You are looking at an example company. Real numbers arrive when departments hand theirs in.',
      working: 'Working out the plan…', sharpening: 'Plan ready. Sharpening the details…', ready: 'Plan ready', insights: 'Finding what is in the way…',
      sentence: 'This week: make {units} units, run {trips} truck trips, buy {buy} of materials, collect {cashIn} on delivery. Profit {profit}. Promises kept {service}.',
      profit: 'Profit this week', profitHint: 'sales minus materials, bought goods, overtime, fuel and freight',
      cashEnd: 'Cash on Friday', floor: 'floor {v}', promises: 'Promises kept', filled: '{v} of all demand filled',
      inWay: 'What is in the way', inWayHint: 'If you could have 10% more of one thing this week, this is what it would be worth.',
      nothingBinds: 'Nothing is binding. The market is the limit.', worth: 'one more {unit} is worth {v}', tenMore: '10% more would add {v}', notLimiting: 'Not limiting this week',
      decisions: 'Decisions for you', decisionsHint: 'Each option has been planned through. The first option is what the plan does on its own.',
      decided: 'Decided', undo: 'Undo', noCards: 'No decisions need you this week.',
      deptStatus: 'Who has handed in', handedIn: 'handed in {when}', missing: 'nothing yet, using example figures', open: 'Open', ask: 'Copy request', copied: 'Copied',
      agoMin: '{n} min ago', agoH: '{n} h ago', agoD: '{n} days ago', justNow: 'just now', by: 'by {n}',
      proven: 'Plan proven best.', notProven: 'Best plan found in the time allowed; one up to {v} better may exist.',
      // details
      make: 'Make', product: 'Product', units: 'Units', cases: 'Cases', notRun: 'not run this week', line: 'Line', lineUse: 'Line hours', setup: 'changeovers', labour: 'People', overtime: 'overtime', power: 'Power', grid: 'grid', generator: 'generator', coldRoom: 'Cold room at week end',
      buy: 'Buy this week', material: 'Material', have: 'On hand + arriving', need: 'Needed', buyCol: 'Buy', spend: 'Spend', nothingToBuy: 'Nothing needs buying.', boughtIn: 'Bought-in goods',
      ship: 'Ship', mapTitle: 'Where the week goes', region: 'Region', trips: 'Trips', trip1: 'trip', tripsN: 'trips', load: 'Load', fill: 'Demand filled', sales: 'Sales', freight: 'Freight', afterFreight: 'After freight', cod: 'Cash on delivery', credit: 'On credit', depot: 'Depot', noService: 'Not served', legend: 'Share of demand delivered',
      without: 'Who goes without', withoutHint: 'Demand the plan does not serve. A red figure is a promise broken; the rest is demand you could not or should not meet this week.', avail: 'available', demanded: 'demanded', shipped: 'shipped', noCuts: 'Everyone gets what they asked for.', promised: 'promised',
      fleet: 'The fleet', loadFactor: 'load factor', hours: 'h',
      deptCompare: 'If one department ran the week', deptCompareHint: 'Same company, same limits. Each row follows one instinct; every row is judged by the same economics, including the cost of a broken promise (half the price of each promised case not delivered).',
      balanced: 'Balanced plan (this room)', salesRow: 'Sales: say yes to every order', productionRow: 'Production: long runs, full plant', fleetRow: 'Fleet: fewest kilometres, promises only', financeRow: 'Finance: cash on delivery only, no overtime, no generator',
      broken: 'Broken promises', net: 'Profit after promises', vs: 'vs balanced', km: 'km',
      // money
      moneyTitle: 'The week in cash', startCash: 'Cash at the start', collected: 'Collected on delivery', materials: 'Materials bought', boughtGoods: 'Bought-in goods', otCost: 'Overtime', genCost: 'Generator fuel', freightCost: 'Fuel, fees and drivers', endCash: 'Cash on Friday', creditOut: 'Sold on credit (to collect later)', creditBy: 'Credit by region', limit: 'line', moneyHint: 'Profit and cash are different things. Profit counts materials when they are used; cash counts them when they are paid for. A week can be profitable and still leave you short of cash.',
      // what if
      wiHint: 'Tick what might happen. The week is re-planned with it, and you see what moves.', today: 'Today', withScen: 'With what you ticked', change: 'Change', noScen: 'Tick a scenario to see the difference.', computing: 'Computing…',
      powercut: 'Grid power halves', powercutD: 'Half the grid hours. The generator fills in at its fuel cost.',
      fuel30: 'Fuel costs 30% more', fuel30D: 'Every kilometre costs more. Long routes feel it first.',
      devalue: 'The pound loses 20%', devalueD: 'Domestic prices, local inputs and local wages are worth less in hard currency. Exports and imports do not move.',
      shiplate: 'Imported shipments are late', shiplateD: 'Nothing imported arrives this week. You run on stock.',
      reeferdown: 'One refrigerated truck down', reeferdownD: 'Cheese can only ride cold, so cold hours become scarce.',
      detour: 'Northern road detour', detourD: 'Aleppo and Hama take 60% longer and 40% more kilometres.',
      bigexport: 'A big export order lands', bigexportD: 'Export demand doubles and half of it is a firm promise.',
      latepayer: 'A big customer pays late', latepayerD: 'Cash available this week falls by 30%.',
      creditfreeze: 'Biggest credit region frozen', creditfreezeD: 'No new credit to the region with the largest line. Cash on delivery only.',
      // departments (GM view)
      deptsHint: 'Each department has a short list of what the plan needs from it. Open a department to hand in, or copy its request to send it.',
      needs: 'What we need from you', whyNeeded: 'Why', lastHandin: 'Last hand-in', files: 'Documents', none: 'none', openAs: 'Open as {d}', requestMsg: 'Hello {d}. For this week’s plan the Control Room needs from you:\n{list}\nYou can type it in the Control Room, paste it from Excel, upload your sheet, or send a photo of it. Thank you.',
      // department view
      handinTitle: '{d}: what we need from you this week', typeIt: 'Type it', paste: 'Paste from Excel', upload: 'Upload a file', photo: 'Photo of the sheet', template: 'Copy template', saveTemplate: 'Save template', readIt: 'Read it', cancel: 'Cancel', confirm: 'Looks right, use it', aiRead: 'Let Claude read it', aiBusy: 'Claude is reading…', aiFail: 'Claude could not read it. Check the file or type the numbers.', aiNone: 'Reading photos needs Claude, which is not available here. Attach the photo as a document and type the numbers.',
      previewTitle: 'Check before using', rowsFound: '{n} rows found', newNames: 'New names that will be added: {list}', issues: '{n} cells could not be read', mapping: 'Which column is which?', ignore: 'ignore', confidenceLow: 'Some columns were not recognised. Match them below or let Claude read the file.',
      xlsxNeed: 'Reading Excel files needs an internet connection the first time. Save the sheet as CSV and upload that instead.', badFile: 'Could not read this file.',
      addRow: '+ Row', removeRow: 'Remove', doneRows: 'Use these rows', unsaved: 'not handed in yet', ready1: 'ready to hand in', fromExample: 'example figures', fromHandin: 'from your last hand-in',
      attach: 'Attach a document', attachHint: 'Any file: a photo of a sheet, a PDF, an Excel file. Kept with this week’s hand-in.', noteLbl: 'Note to the GM', handIn: 'Hand in to the GM', handedOk: 'Handed in. The plan has been updated.', handCode: 'Copy hand-in code', handCodeHint: 'No shared room here. Copy this code and send it to the GM; they paste it under Data → Receive.',
      yourEffect: 'What your numbers do this week', devStored: 'kept on this device', cloudStored: 'in the shared room',
      // data
      dataTitle: 'Everything', copy: 'Copy', loadBtn: 'Load', importHint: 'Paste a full copy here and press Load.', reset: 'Back to the example company', badJson: 'That is not a copy from this room.', receive: 'Receive a hand-in', receiveHint: 'Paste a hand-in code a department sent you.', received: 'Received and applied.',
      cloudOn: 'Shared room: departments hand in from their own devices and everyone sees the same plan.', cloudOff: 'This device only. Hand-ins travel as codes you paste.',
      howTitle: 'How it decides', how1: 'Every department’s numbers become one set of rules: orders and promises, line hours, materials, people, power, trucks, credit lines and cash.', how2: 'An optimizer finds the week with the highest profit that breaks none of them. Trips are whole trucks and a product either runs or it does not, so every half-empty truck and every changeover is a real cost.', how3: 'Then it asks what each limit costs you, turns the big trade-offs into decision cards, and shows what each department’s instinct alone would have cost.', how4: 'It does not know what it was not told. A wrong number in, a confident wrong plan out. That is why every hand-in is previewed before it counts.',
      unsolved: 'The plan could not be solved with these numbers. Check for an empty or negative field.', hour: 'hour', case1: 'case', unit1: 'unit',
      // card text
      cardCredit: '{r} wants to buy more on credit than its line allows. Raise the line?', optKeep: 'Keep as is', optPlus25: 'Line +25%', optPlus50: 'Line +50%',
      cardOvertime: 'The plant could use more overtime than People allowed. Approve more?', optOt100: '+100 hours', optOt200: '+200 hours',
      cardGenerator: 'Grid power is short and the generator is at its limit. Run a second set?', optGen50: 'Generator +50%',
      cardScarce: 'There is not enough {p} for everyone. Who gets it?', optMargin: 'Best margin first (the plan)', optProtect: 'Protect {r}', optSpread: 'Give everyone at least half',
      cardFar: '{r} is {h} hours away. Send a truck this week?', optGo: 'Go', optSkip: 'Skip this week',
      cardRush: '{m} is running out. Pay 20% more for a rush order?', optNo: 'No', optRush: 'Rush it',
      cardLoss: '{r} buys {p} at {price}, which is below what it costs. Keep the account?', optDrop: 'Drop it this week',
      cardShift: 'The {l} is full. Add a shift (+15 hours)?', optShift: 'Add the shift',
      pvProfit: 'profit', pvCash: 'cash', pvPromises: 'promises', pvCredit: 'credit', pvSame: 'as planned', pvCases: 'cases'
    },
    ar: {
      title: 'غرفة التحكم – سكاي', subtitle: 'الشركة كلها، أسبوع واحد، خطة واحدة', week: 'الأسبوع', iam: 'أنا', langBtn: 'English',
      home: 'هذا الأسبوع', details: 'الإنتاج والتوزيع', money: 'النقد', whatif: 'ماذا لو', depts: 'الأقسام', data: 'البيانات',
      sample: 'أنت تنظر إلى شركة تجريبية. الأرقام الحقيقية تأتي عندما تسلّم الأقسام أرقامها.',
      working: 'جارٍ إعداد الخطة…', sharpening: 'الخطة جاهزة. جارٍ ضبط التفاصيل…', ready: 'الخطة جاهزة', insights: 'جارٍ البحث عمّا يعيقك…',
      sentence: 'هذا الأسبوع: ننتج {units} وحدة، ونسيّر {trips} رحلة شاحنة، ونشتري مواد بـ{buy}، ونحصّل {cashIn} عند التسليم. الربح {profit}. الوعود المنفَّذة {service}.',
      profit: 'ربح هذا الأسبوع', profitHint: 'المبيعات ناقص المواد والبضاعة المشتراة والإضافي والمازوت والنقل',
      cashEnd: 'النقد يوم الجمعة', floor: 'الحد الأدنى {v}', promises: 'الوعود المنفَّذة', filled: '{v} من كامل الطلب مُغطّى',
      inWay: 'ما الذي يعيقك', inWayHint: 'لو حصلت على 10% زيادة من شيء واحد هذا الأسبوع، هذا ما سيساويه.',
      nothingBinds: 'لا شيء يعيقك. السوق هو الحد.', worth: 'كل {unit} إضافية تساوي {v}', tenMore: '10% زيادة تضيف {v}', notLimiting: 'لا يعيقك هذا الأسبوع',
      decisions: 'قرارات تنتظرك', decisionsHint: 'كل خيار جرى تخطيطه حتى النهاية. الخيار الأول هو ما تفعله الخطة وحدها.',
      decided: 'تقرر', undo: 'تراجع', noCards: 'لا قرارات تحتاجك هذا الأسبوع.',
      deptStatus: 'من سلّم أرقامه', handedIn: 'سلّم {when}', missing: 'لا شيء بعد، نستخدم أرقاماً تجريبية', open: 'افتح', ask: 'انسخ الطلب', copied: 'نُسخ',
      agoMin: 'قبل {n} دقيقة', agoH: 'قبل {n} ساعة', agoD: 'قبل {n} يوم', justNow: 'الآن', by: 'بواسطة {n}',
      proven: 'ثبت أن الخطة هي الأفضل.', notProven: 'أفضل خطة وُجدت في الوقت المتاح؛ قد توجد خطة أفضل بما يصل إلى {v}.',
      make: 'الإنتاج', product: 'المنتج', units: 'وحدات', cases: 'كراتين', notRun: 'لا يُنتَج هذا الأسبوع', line: 'الخط', lineUse: 'ساعات الخطوط', setup: 'تبديل', labour: 'العمال', overtime: 'إضافي', power: 'الكهرباء', grid: 'الشبكة', generator: 'المولدة', coldRoom: 'البراد آخر الأسبوع',
      buy: 'مشتريات الأسبوع', material: 'المادة', have: 'موجود + وارد', need: 'المطلوب', buyCol: 'اشترِ', spend: 'التكلفة', nothingToBuy: 'لا حاجة لشراء شيء.', boughtIn: 'بضاعة جاهزة مشتراة',
      ship: 'التوزيع', mapTitle: 'إلى أين يذهب الأسبوع', region: 'المنطقة', trips: 'رحلات', trip1: 'رحلة', tripsN: 'رحلات', load: 'الحمولة', fill: 'تغطية الطلب', sales: 'المبيعات', freight: 'النقل', afterFreight: 'بعد النقل', cod: 'نقداً عند التسليم', credit: 'بالدين', depot: 'المستودع', noService: 'غير مخدوم', legend: 'نسبة الطلب المُسلَّم',
      without: 'من يبقى بلا بضاعة', withoutHint: 'طلب لا تخدمه الخطة. الرقم الأحمر وعدٌ مكسور؛ الباقي طلب لا تستطيع أو لا ينبغي أن تلبيه هذا الأسبوع.', avail: 'متاح', demanded: 'مطلوب', shipped: 'مُرسَل', noCuts: 'الجميع يحصل على ما طلب.', promised: 'موعود',
      fleet: 'الأسطول', loadFactor: 'نسبة الحمولة', hours: 'س',
      deptCompare: 'لو أدار قسم واحد الأسبوع', deptCompareHint: 'نفس الشركة ونفس الحدود. كل سطر يتبع غريزة واحدة، وكل الأسطر تُحكم بنفس الحساب، بما فيه ثمن الوعد المكسور (نصف سعر كل كرتونة موعودة لم تُسلَّم).',
      balanced: 'الخطة المتوازنة (هذه الغرفة)', salesRow: 'المبيعات: نعم لكل طلب', productionRow: 'الإنتاج: تشغيل طويل ومعمل ممتلئ', fleetRow: 'الأسطول: أقل كيلومترات، الوعود فقط', financeRow: 'المالية: نقداً عند التسليم فقط، بلا إضافي ولا مولدة',
      broken: 'وعود مكسورة', net: 'الربح بعد الوعود', vs: 'مقابل المتوازنة', km: 'كم',
      moneyTitle: 'الأسبوع نقداً', startCash: 'النقد في البداية', collected: 'محصَّل عند التسليم', materials: 'مواد مشتراة', boughtGoods: 'بضاعة جاهزة مشتراة', otCost: 'إضافي', genCost: 'مازوت المولدة', freightCost: 'وقود ورسوم وسائقون', endCash: 'النقد يوم الجمعة', creditOut: 'بيع بالدين (يُحصَّل لاحقاً)', creditBy: 'الدين حسب المنطقة', limit: 'السقف', moneyHint: 'الربح والنقد شيئان مختلفان. الربح يحسب المواد عند استعمالها؛ النقد يحسبها عند دفع ثمنها. قد يكون الأسبوع رابحاً ويتركك بلا نقد.',
      wiHint: 'اختر ما قد يحدث. يُعاد تخطيط الأسبوع معه وترى ما الذي تحرّك.', today: 'الآن', withScen: 'مع ما اخترته', change: 'التغيير', noScen: 'اختر سيناريو لترى الفرق.', computing: 'جارٍ الحساب…',
      powercut: 'كهرباء الشبكة تنقص للنصف', powercutD: 'نصف ساعات الشبكة. المولدة تعوّض بتكلفة مازوتها.',
      fuel30: 'الوقود يغلو 30%', fuel30D: 'كل كيلومتر يكلف أكثر. الطرق البعيدة تشعر به أولاً.',
      devalue: 'الليرة تخسر 20%', devalueD: 'الأسعار المحلية والمواد والأجور المحلية تساوي أقل بالعملة الصعبة. التصدير والمستوردات لا تتغير.',
      shiplate: 'الشحنات المستوردة تتأخر', shiplateD: 'لا يصل أي مستورد هذا الأسبوع. تعمل على المخزون.',
      reeferdown: 'شاحنة مبرّدة معطّلة', reeferdownD: 'الجبنة لا تركب إلا مبرّدة، فتصبح ساعات التبريد نادرة.',
      detour: 'تحويلة على الطريق الشمالي', detourD: 'حلب وحماة تأخذان وقتاً أطول بـ60% وكيلومترات أكثر بـ40%.',
      bigexport: 'طلبية تصدير كبيرة', bigexportD: 'طلب التصدير يتضاعف ونصفه وعد ثابت.',
      latepayer: 'عميل كبير يتأخر بالدفع', latepayerD: 'النقد المتاح هذا الأسبوع ينقص 30%.',
      creditfreeze: 'تجميد أكبر منطقة دين', creditfreezeD: 'لا دين جديد للمنطقة ذات أكبر سقف. نقداً عند التسليم فقط.',
      deptsHint: 'لكل قسم قائمة قصيرة بما تحتاجه الخطة منه. افتح القسم للتسليم، أو انسخ طلبه لإرساله.',
      needs: 'ما نحتاجه منكم', whyNeeded: 'لماذا', lastHandin: 'آخر تسليم', files: 'المستندات', none: 'لا شيء', openAs: 'افتح كـ{d}', requestMsg: 'مرحباً {d}. لخطة هذا الأسبوع تحتاج غرفة التحكم منكم:\n{list}\nيمكنكم كتابتها في غرفة التحكم، أو لصقها من إكسل، أو رفع الجدول، أو إرسال صورة له. شكراً.',
      handinTitle: '{d}: ما نحتاجه منكم هذا الأسبوع', typeIt: 'اكتبها', paste: 'الصق من إكسل', upload: 'ارفع ملفاً', photo: 'صورة الجدول', template: 'انسخ النموذج', saveTemplate: 'احفظ النموذج', readIt: 'اقرأه', cancel: 'إلغاء', confirm: 'صحيح، استخدمه', aiRead: 'دع Claude يقرأه', aiBusy: 'Claude يقرأ…', aiFail: 'لم يستطع Claude قراءته. تحقق من الملف أو اكتب الأرقام.', aiNone: 'قراءة الصور تحتاج Claude وهو غير متاح هنا. أرفق الصورة كمستند واكتب الأرقام.',
      previewTitle: 'تحقق قبل الاستخدام', rowsFound: 'وُجد {n} سطراً', newNames: 'أسماء جديدة ستُضاف: {list}', issues: '{n} خلية تعذّرت قراءتها', mapping: 'أي عمود هو ماذا؟', ignore: 'تجاهل', confidenceLow: 'بعض الأعمدة لم تُعرَف. طابقها أدناه أو دع Claude يقرأ الملف.',
      xlsxNeed: 'قراءة ملفات إكسل تحتاج اتصالاً بالإنترنت أول مرة. احفظ الجدول بصيغة CSV وارفعه.', badFile: 'تعذّرت قراءة هذا الملف.',
      addRow: '+ سطر', removeRow: 'حذف', doneRows: 'استخدم هذه الأسطر', unsaved: 'لم يُسلَّم بعد', ready1: 'جاهز للتسليم', fromExample: 'أرقام تجريبية', fromHandin: 'من آخر تسليم لكم',
      attach: 'أرفق مستنداً', attachHint: 'أي ملف: صورة جدول، PDF، ملف إكسل. يُحفظ مع تسليم هذا الأسبوع.', noteLbl: 'ملاحظة للمدير العام', handIn: 'سلّم للمدير العام', handedOk: 'تم التسليم. تحدّثت الخطة.', handCode: 'انسخ رمز التسليم', handCodeHint: 'لا غرفة مشتركة هنا. انسخ هذا الرمز وأرسله للمدير العام؛ يلصقه في البيانات ← استلام.',
      yourEffect: 'ما تفعله أرقامكم هذا الأسبوع', devStored: 'محفوظ على هذا الجهاز', cloudStored: 'في الغرفة المشتركة',
      dataTitle: 'كل شيء', copy: 'نسخ', loadBtn: 'تحميل', importHint: 'الصق نسخة كاملة هنا واضغط تحميل.', reset: 'العودة إلى الشركة التجريبية', badJson: 'هذه ليست نسخة من هذه الغرفة.', receive: 'استلام تسليم', receiveHint: 'الصق رمز تسليم أرسله لك قسم.', received: 'استُلم وطُبّق.',
      cloudOn: 'غرفة مشتركة: الأقسام تسلّم من أجهزتها والجميع يرى الخطة نفسها.', cloudOff: 'هذا الجهاز فقط. التسليمات تنتقل كرموز تلصقها.',
      howTitle: 'كيف تقرر', how1: 'أرقام كل قسم تصبح مجموعة قواعد واحدة: الطلبات والوعود، ساعات الخطوط، المواد، العمال، الكهرباء، الشاحنات، سقوف الدين والنقد.', how2: 'مُحسِّن رياضي يجد الأسبوع ذا أعلى ربح دون أن يخالف أي قاعدة. الرحلات شاحنات كاملة والمنتج إما يعمل أو لا، فكل شاحنة نصف فارغة وكل تبديل كلفة حقيقية.', how3: 'ثم تسأل ما الذي يكلفك كل حد، وتحوّل المفاضلات الكبيرة إلى بطاقات قرار، وتُظهر ماذا كانت ستكلف غريزة كل قسم وحده.', how4: 'الأداة لا تعرف ما لم يُقال لها. رقم خاطئ يدخل، خطة خاطئة وواثقة تخرج. لهذا يُعرض كل تسليم قبل أن يُحتسب.',
      unsolved: 'تعذّر حلّ الخطة بهذه الأرقام. تحقق من حقل فارغ أو سالب.', hour: 'ساعة', case1: 'كرتونة', unit1: 'وحدة',
      cardCredit: '{r} تريد الشراء بالدين أكثر مما يسمح سقفها. نرفع السقف؟', optKeep: 'نبقيه كما هو', optPlus25: 'السقف +25%', optPlus50: 'السقف +50%',
      cardOvertime: 'المعمل يستفيد من إضافي أكثر مما سمحت به الموارد البشرية. نوافق على المزيد؟', optOt100: '+100 ساعة', optOt200: '+200 ساعة',
      cardGenerator: 'كهرباء الشبكة ناقصة والمولدة عند حدها. نشغّل مجموعة ثانية؟', optGen50: 'المولدة +50%',
      cardScarce: 'لا يكفي {p} للجميع. من يحصل عليه؟', optMargin: 'الأعلى ربحاً أولاً (الخطة)', optProtect: 'نحمي {r}', optSpread: 'نعطي الجميع النصف على الأقل',
      cardFar: '{r} تبعد {h} ساعة. نرسل شاحنة هذا الأسبوع؟', optGo: 'نرسل', optSkip: 'نؤجل هذا الأسبوع',
      cardRush: '{m} على وشك النفاد. ندفع 20% زيادة لطلبية مستعجلة؟', optNo: 'لا', optRush: 'نستعجلها',
      cardLoss: '{r} تشتري {p} بـ{price}، وهو أقل من كلفته. نبقي الحساب؟', optDrop: 'نوقفه هذا الأسبوع',
      cardShift: '{l} ممتلئ. نضيف وردية (+15 ساعة)؟', optShift: 'نضيف الوردية',
      pvProfit: 'الربح', pvCash: 'النقد', pvPromises: 'الوعود', pvCredit: 'الدين', pvSame: 'كما في الخطة', pvCases: 'كرتونة'
    }
  };
  function t(k, vars) { var s = T[state.lang][k] !== undefined ? T[state.lang][k] : (T.en[k] !== undefined ? T.en[k] : k); if (vars) for (var v in vars) s = s.split('{' + v + '}').join(vars[v]); return s; }
  function nm(o) { return S.nm(o, state.lang); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n, dec) { if (!isFinite(n)) return '–'; return Number(n).toLocaleString('en-US', { maximumFractionDigits: dec || 0, minimumFractionDigits: dec || 0 }); }
  function money(n, dec) { return fmt(n, dec) + ' ' + esc(D().currency || ''); }
  function pct(x) { return fmt(x * 100) + '%'; }
  function signed(n, dec) { var s = fmt(Math.abs(n), dec); return n > 1e-6 ? '+' + s : n < -1e-6 ? '−' + s : s; }
  function bar(v, max, cls) { var w = max > 0 ? Math.min(100, Math.max(0, v / max * 100)) : 0; return '<div class="bar ' + (cls || '') + '"><span style="width:' + w.toFixed(1) + '%"></span></div>'; }
  function tone(r) { return r > 0.98 ? 'bad' : r > 0.85 ? 'warn' : 'good'; }
  function fillTone(f) { return f > 0.9 ? 'good' : f > 0.5 ? 'warn' : 'bad'; }
  function ago(iso) { var ms = Date.now() - new Date(iso).getTime(); if (!(ms >= 0)) return ''; var mn = Math.round(ms / 60000); if (mn < 1) return t('justNow'); if (mn < 60) return t('agoMin', { n: mn }); var h = Math.round(mn / 60); if (h < 48) return t('agoH', { n: h }); return t('agoD', { n: Math.round(h / 24) }); }
  function unitName(u) { return u === 'h' ? t('hour') : u === 'case' ? t('case1') : u === 'pc' ? t('unit1') : esc(u); }

  // ------------------------------------------------------------------ data
  var Dcache = null;
  function D() { if (!Dcache) { var d = S.clone(state.base); state.overrides.forEach(function (o) { d = M.applyPatches(d, o.patches); }); Dcache = S.sanitize(d); } return Dcache; }
  function touch() { Dcache = null; state.updatedAt = Date.now(); ST.saveLocal(persistable()); }
  function persistable() { return { base: state.base, handins: state.handins, overrides: state.overrides, lang: state.lang, role: state.role, week: state.week, isSample: state.isSample, updatedAt: state.updatedAt, applied: state.applied, drafts: drafts }; }
  function load() {
    var s = ST.loadLocal();
    if (s && s.base && s.base.products) { state.base = s.base; state.handins = s.handins || {}; state.overrides = s.overrides || []; state.lang = s.lang || state.lang; state.role = s.role || 'gm'; state.week = s.week || ''; state.isSample = !!s.isSample; state.updatedAt = s.updatedAt || 0; state.applied = s.applied || {}; drafts = s.drafts || {}; }
    else { state.base = S.sampleData(); state.isSample = true; }
    S.sanitize(state.base);
  }

  // ------------------------------------------------------------------ solver, in a worker when possible
  var worker = null, pendingJobs = {}, seq = 0;
  function startWorker() {
    try {
      if (!window.SKY_WORKER_SRC || !window.Worker) return;
      var url = URL.createObjectURL(new Blob([window.SKY_WORKER_SRC], { type: 'text/javascript' }));
      var w = new Worker(url);
      w.onmessage = function (ev) { var m = ev.data, p = pendingJobs[m.id]; if (!p) return; if (m.progress && p.onProgress) p.onProgress(m.progress); if (m.done) { delete pendingJobs[m.id]; if (m.error) p.reject(new Error(m.error)); else p.resolve(m.result); } };
      w.onerror = function () { worker = null; for (var id in pendingJobs) { pendingJobs[id].reject(new Error('worker')); } pendingJobs = {}; };
      worker = w;
    } catch (e) { worker = null; }
  }
  function run(op, payload, onProgress) {
    return new Promise(function (res, rej) {
      var id = ++seq, msg = { id: id, op: op }; for (var k in payload) msg[k] = payload[k];
      if (worker) { pendingJobs[id] = { resolve: res, reject: rej, onProgress: onProgress }; worker.postMessage(msg); }
      else setTimeout(function () { try { window.SKY_HANDLE(msg, function (m) { if (m.progress && onProgress) onProgress(m.progress); if (m.done) { if (m.error) rej(new Error(m.error)); else res(m.result); } }); } catch (e) { rej(e); } }, 0);
    });
  }
  var gen = 0;
  function compute() {
    var my = ++gen, d = D();
    R = { busy: true, stage: 'start', plan: null, relaxed: null, bn: null, cards: null, dp: null, scen: null };
    render();
    run('plan', { D: d, budget: 90 }, function (p) { if (my !== gen) return; if (p.relaxed) R.relaxed = p.relaxed; R.stage = p.stage; render(); })
      .then(function (res) {
        if (my !== gen) return null; R.plan = res.plan; R.relaxed = res.relaxed; R.stage = 'plan'; render();
        return run('insights', { D: d, base: res.plan, budget: 50 }, function (p) { if (my !== gen) return; if (p.bn) R.bn = p.bn; if (p.cards) R.cards = p.cards; render(); });
      })
      .then(function (res) { if (my !== gen || !res) return; R.bn = res.bn; R.cards = res.cards; R.dp = res.dp; R.busy = false; R.stage = 'done'; render(); if (activeScen().length) runScenario(); })
      .catch(function (e) { if (my !== gen) return; R.busy = false; R.error = String(e && e.message || e); render(); });
  }
  function activeScen() { return Object.keys(scen).filter(function (k) { return scen[k]; }); }
  var scenSeq = 0;
  function runScenario() {
    var keys = activeScen(), my = gen, mine = ++scenSeq;
    if (!keys.length) { R.scen = null; R.scenBusy = false; render(); return; }
    R.scenBusy = true; render();
    run('scenario', { D: D(), keys: keys, budget: 60 }).then(function (res) {
      if (mine !== scenSeq) return;                 // a newer scenario request superseded this one
      if (my !== gen) return;                       // the data changed meanwhile; compute() re-runs the scenario when it finishes
      R.scen = res.scen; R.scenBn = res.scenBn; R.scenBusy = false; render();
    }).catch(function () { if (mine === scenSeq) { R.scenBusy = false; render(); } });
  }
  var timer = null;
  function changed() { touch(); R.stage = 'queued'; R.busy = true; clearTimeout(timer); timer = setTimeout(compute, 350); if (cloud.on && cloud.canEdit) pushCompany(); window.SKY_DEBUG = { worker: !!worker, stage: 'queued', cloud: cloud.on }; }

  // ------------------------------------------------------------------ cloud sync
  function pushCompany() { ST.cloudSet('company/data', { base: state.base, overrides: state.overrides, week: state.week, isSample: state.isSample, applied: state.applied, updatedAt: state.updatedAt, by: cloud.uid }); }
  function adoptCompany(doc) {
    if (!doc || !doc.base || !doc.base.products || !(doc.updatedAt > state.updatedAt)) return;
    state.base = doc.base; state.overrides = doc.overrides || []; state.week = doc.week || state.week; state.isSample = !!doc.isSample; state.applied = doc.applied || {}; state.updatedAt = doc.updatedAt;
    S.sanitize(state.base); Dcache = null; ST.saveLocal(persistable()); clearTimeout(timer); timer = setTimeout(compute, 100);
  }
  function applyHandin(h, fromCloud) {
    if (!h || !h.dept) return false;
    var t0 = new Date(h.at).getTime() || 0;
    if (fromCloud && state.applied[h.dept] && new Date(state.applied[h.dept]).getTime() >= t0) { state.handins[h.dept] = state.handins[h.dept] || h; return false; }
    (h.created || []).forEach(function (c) { S.resolve(state.base, c.type, c.text, true); });
    var ids = (h.created || []).reduce(function (o, c) { o[c.text] = true; return o; }, {});
    for (var dsId in h.tables || {}) { var ds = S.DATASETS[dsId]; if (!ds) continue; var rows = h.tables[dsId]; rows = rows.map(function (r) { var r2 = {}; for (var k in r) r2[k] = r[k]; ds.fields.forEach(function (f) { if (f.type === 'ref' && r2[f.id]) { var res = S.resolve(state.base, f.ref, r2[f.id], true); if (res) r2[f.id] = res.id; } }); return r2; }); try { ds.apply(state.base, rows); } catch (e) { } }
    S.sanitize(state.base);
    state.handins[h.dept] = h; state.applied[h.dept] = h.at; state.isSample = false;
    void ids;
    return true;
  }
  function startCloud() {
    ST.init().then(function (c) {
      cloud.on = !!c.cloud; cloud.canEdit = !!c.canEdit; cloud.uid = c.uid;
      render();
      if (!cloud.on) return;
      ST.cloudGet('company/data').then(function (doc) {
        if (doc) adoptCompany(doc); else if (cloud.canEdit) pushCompany();
        ST.cloudWatch('company/data', function (d2) { adoptCompany(d2); });
        ST.cloudWatchCollection('handins', function (docs) {
          var any = false;
          docs.forEach(function (h) { if (applyHandin(h, true)) any = true; });
          if (any) { changed(); } else render();
          var ids = docs.map(function (h) { return h.by; }).filter(Boolean);
          ST.names(ids).then(function (n) { for (var k in n) cloud.names[k] = n[k]; render(); });
        });
      });
    });
  }

  // ------------------------------------------------------------------ hand-ins (department side)
  function draft(dept) { if (!drafts[dept]) drafts[dept] = { dept: dept, tables: {}, created: [], files: [], note: '' }; return drafts[dept]; }
  function handIn(dept) {
    var dr = draft(dept);
    var h = { dept: dept, at: new Date().toISOString(), by: cloud.uid || null, note: dr.note || '', files: dr.files || [], tables: dr.tables || {}, created: dr.created || [] };
    applyHandin(h, false);
    drafts[dept] = { dept: dept, tables: {}, created: [], files: [], note: '', last: h };
    changed();
    if (cloud.on) ST.cloudSet('handins/' + dept, h);
    ui.flash = t('handedOk'); render();
  }
  function handinCode(dept) { var h = state.handins[dept]; return h ? JSON.stringify(h) : ''; }

  // ------------------------------------------------------------------ views: GM home
  function stageText() {
    if (R.error) return t('unsolved');
    if (!R.plan && !R.relaxed) return t('working');
    if (!R.plan) return t('sharpening');
    if (R.busy) return t('insights');
    return t('ready');
  }
  function planNow() { return R.plan || R.relaxed; }
  function tile(label, value, sub, barHtml) { return '<div class="tile"><div class="label">' + esc(label) + '</div><div class="value">' + value + '</div>' + (barHtml || '') + '<div class="sub">' + sub + '</div></div>'; }
  function resName(b) {
    var d = D();
    if (b.kind === 'line') return nm(d.lines[b.key] && d.lines[b.key].name);
    if (b.kind === 'labour') return state.lang === 'ar' ? 'ساعات العمال' : 'Labour hours';
    if (b.kind === 'otmax') return state.lang === 'ar' ? 'سقف الإضافي' : 'Overtime allowance';
    if (b.kind === 'power') return state.lang === 'ar' ? 'كهرباء الشبكة' : 'Grid power';
    if (b.kind === 'genmax') return state.lang === 'ar' ? 'سعة المولدة' : 'Generator capacity';
    if (b.kind === 'cold') return state.lang === 'ar' ? 'سعة البراد' : 'Cold room space';
    if (b.kind === 'supply' || b.kind === 'stock') return (state.lang === 'ar' ? 'توريد ' : 'Supply of ') + nm(d.materials[b.key] && d.materials[b.key].name);
    if (b.kind === 'buyin') return (state.lang === 'ar' ? 'توفر ' : 'Availability of ') + nm((S.byId(d.products, b.key) || {}).name);
    if (b.kind === 'truck') return (state.lang === 'ar' ? 'ساعات ' : 'Hours of ') + nm(d.trucks[b.key] && d.trucks[b.key].name);
    if (b.kind === 'credit') return (state.lang === 'ar' ? 'سقف دين ' : 'Credit line of ') + nm((S.byId(d.regions, b.key) || {}).name);
    if (b.kind === 'cash') return state.lang === 'ar' ? 'النقد المتاح' : 'Cash in hand';
    if (b.kind === 'market') return state.lang === 'ar' ? 'المزيد من الزبائن' : 'More buyers';
    return b.key;
  }
  function cardText(cd) {
    var d = D(), r = cd.region ? S.byId(d.regions, cd.region) : null, p = cd.product ? S.byId(d.products, cd.product) : null;
    var q, opts = {};
    if (cd.kind === 'credit') { q = t('cardCredit', { r: nm(r && r.name) }); opts = { keep: t('optKeep'), plus25: t('optPlus25'), plus50: t('optPlus50') }; }
    else if (cd.kind === 'overtime') { q = t('cardOvertime'); opts = { keep: t('optKeep'), plus100: t('optOt100'), plus200: t('optOt200') }; }
    else if (cd.kind === 'generator') { q = t('cardGenerator'); opts = { keep: t('optKeep'), plus50: t('optGen50') }; }
    else if (cd.kind === 'scarce') { q = t('cardScarce', { p: nm(p && p.name) }); opts = { margin: t('optMargin'), protect: t('optProtect', { r: nm(r && r.name) }), spread: t('optSpread') }; }
    else if (cd.kind === 'far') { q = t('cardFar', { r: nm(r && r.name), h: fmt(r ? r.hours : 0) }); opts = { go: t('optGo'), skip: t('optSkip') }; }
    else if (cd.kind === 'rush') { q = t('cardRush', { m: nm(d.materials[cd.material] && d.materials[cd.material].name) }); opts = { no: t('optNo'), rush: t('optRush') }; }
    else if (cd.kind === 'loss') { q = t('cardLoss', { r: nm(r && r.name), p: nm(p && p.name), price: money(r && r.d[cd.product] ? r.d[cd.product].price : 0, 2) }); opts = { keep: t('optKeep'), drop: t('optDrop') }; }
    else if (cd.kind === 'shift') { q = t('cardShift', { l: nm(d.lines[cd.line] && d.lines[cd.line].name) }); opts = { keep: t('optKeep'), plus15: t('optShift') }; }
    else { q = cd.id; }
    return { q: q, opts: opts };
  }
  function previewText(pv) {
    if (!pv) return '';
    var parts = [];
    if (Math.abs(pv.profit) >= 1) parts.push(t('pvProfit') + ' ' + signed(pv.profit) + ' ' + esc(D().currency));
    if (Math.abs(pv.cashEnd) >= 1) parts.push(t('pvCash') + ' ' + signed(pv.cashEnd));
    if (Math.abs(pv.shortCases) >= 0.5) parts.push(t('pvPromises') + ' ' + signed(-pv.shortCases) + ' ' + t('pvCases'));
    if (Math.abs(pv.credit) >= 1) parts.push(t('pvCredit') + ' ' + signed(pv.credit));
    return parts.length ? parts.join(' · ') : t('pvSame');
  }
  function viewHome() {
    var h = '', p = planNow(), d = D();
    if (state.isSample) h += '<div class="banner">' + esc(t('sample')) + '</div>';
    h += '<p class="status' + (R.busy || !R.plan ? ' busy' : '') + '">' + esc(stageText()) + '</p>';
    if (R.error || (p && p.status !== 'optimal')) return h + '<div class="banner bad">' + esc(t('unsolved')) + '</div>';
    if (!p) return h;
    h += '<p class="lead">' + esc(t('sentence', { units: fmt(p.unitsMade), trips: fmt(p.trips), buy: money(p.purchases + p.buyIn), cashIn: money(p.cashIn), profit: money(p.profit), service: pct(p.service) })) + '</p>';
    var top = R.bn && R.bn.length && R.bn[0].tight ? R.bn[0] : null;
    h += '<section class="tiles">';
    h += tile(t('profit'), money(p.profit), t('profitHint'));
    h += tile(t('cashEnd'), money(p.cashEnd), t('floor', { v: money(d.cash.buffer) }), bar(p.cashEnd - d.cash.buffer, Math.max(1, d.cash.available), p.cashEnd < d.cash.buffer ? 'bad' : 'good'));
    h += tile(t('promises'), pct(p.service), t('filled', { v: pct(p.fill) }), bar(p.service, 1, p.service > 0.999 ? 'good' : p.service > 0.9 ? 'warn' : 'bad'));
    h += tile(t('inWay'), R.bn ? (top ? esc(resName(top)) : esc(t('nothingBinds'))) : '<span class="muted">…</span>', R.bn && top ? esc(t('worth', { unit: unitName(top.unit), v: money(top.value, top.value < 10 ? 2 : 0) })) : '');
    h += '</section>';
    if (R.plan && !R.plan.proven && R.plan.bound > R.plan.objective + 1) h += '<p class="note">' + esc(t('notProven', { v: money(R.plan.bound - R.plan.objective) })) + '</p>';
    // In the way
    h += '<section><h2>' + esc(t('inWay')) + '</h2><p class="muted">' + esc(t('inWayHint')) + '</p>';
    if (!R.bn) h += '<p class="muted">' + esc(t('computing')) + '</p>';
    else {
      var tight = R.bn.filter(function (x) { return x.tight; }).slice(0, 5), maxGain = tight.length ? tight[0].gain : 1;
      if (!tight.length) h += '<p>' + esc(t('nothingBinds')) + '</p>';
      h += '<div class="bn">';
      tight.forEach(function (x, i) { h += '<div class="bnrow' + (i === 0 ? ' first' : '') + '"><div class="bnname">' + esc(resName(x)) + '</div>' + bar(x.gain, maxGain, i === 0 ? 'bad' : 'warn') + '<div class="bnval">' + esc(t('tenMore', { v: money(x.gain) })) + ' <span class="muted small">· ' + esc(t('worth', { unit: unitName(x.unit), v: money(x.value, x.value < 10 ? 2 : 0) })) + '</span></div></div>'; });
      h += '</div></section>';
    }
    // Decisions
    h += '<section><h2>' + esc(t('decisions')) + '</h2><p class="muted">' + esc(t('decisionsHint')) + '</p>';
    var decidedIds = {}; state.overrides.forEach(function (o) { decidedIds[o.cardId] = o.optionId; });
    var shown = 0;
    state.overrides.forEach(function (o) {
      shown++;
      h += '<div class="card decided"><div class="q">' + esc(o.question) + '</div><div class="muted small">' + esc(t('decided')) + ': <b>' + esc(o.label) + '</b> · ' + esc(o.previewText || '') + ' <button class="ghost tiny" data-act="undo" data-card="' + esc(o.cardId) + '">' + esc(t('undo')) + '</button></div></div>';
    });
    if (!R.cards) h += '<p class="muted">' + esc(t('computing')) + '</p>';
    else {
      R.cards.forEach(function (cd) {
        if (decidedIds[cd.id]) return;
        shown++;
        var tx = cardText(cd);
        h += '<div class="card" data-cardid="' + esc(cd.id) + '"><div class="q">' + esc(tx.q) + '</div><div class="opts">';
        cd.options.forEach(function (op, i) { h += '<button class="opt' + (i === 0 ? ' first' : '') + '" data-act="decide" data-card="' + esc(cd.id) + '" data-opt="' + esc(op.id) + '"><b>' + esc(tx.opts[op.id] || op.id) + '</b><span class="small">' + previewText(op.preview) + '</span></button>'; });
        h += '</div></div>';
      });
      if (!shown) h += '<p>' + esc(t('noCards')) + '</p>';
    }
    h += '</section>';
    // Department status
    h += '<section><h2>' + esc(t('deptStatus')) + '</h2><div class="chips">';
    S.DEPTS.filter(function (dp) { return dp.id !== 'gm'; }).forEach(function (dp) {
      var hi = state.handins[dp.id];
      h += '<button class="chip ' + (hi ? 'ok' : 'warn') + '" data-act="role" data-role="' + dp.id + '"><b>' + esc(nm(dp.name)) + '</b><span class="small">' + esc(hi ? t('handedIn', { when: ago(hi.at) }) : t('missing')) + '</span></button>';
    });
    h += '</div></section>';
    return h;
  }

  // ------------------------------------------------------------------ views: details
  function mapSvg(p) {
    if (typeof MAP === 'undefined') return '';
    var d = D(), routeOf = {};
    d.regions.forEach(function (r) { (r.govs || []).forEach(function (g) { routeOf[g] = r.id; }); });
    var h = '<svg viewBox="0 0 ' + MAP.W + ' ' + MAP.H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(t('mapTitle')) + '">';
    var ids = Object.keys(MAP.paths).filter(function (g) { return g !== 'damascus'; }).concat(['damascus']);
    ids.forEach(function (g) {
      var rid = routeOf[g], o = rid ? S.byId(p.regions, rid) : null, r = rid ? S.byId(d.regions, rid) : null;
      var fill = 'var(--line)', op = 1, title = g;
      if (o) { fill = 'var(--' + fillTone(o.fill) + ')'; op = o.casesTotal > 0.5 ? 0.25 + 0.65 * Math.min(1, o.fill) : 0.12; title = nm(r.name) + ': ' + fmt(o.casesTotal) + ' ' + t('cases') + ', ' + pct(o.fill); }
      h += '<path d="' + MAP.paths[g] + '" fill="' + fill + '" fill-opacity="' + op.toFixed(2) + '"><title>' + esc(title) + '</title></path>';
    });
    d.regions.forEach(function (r) {
      var gs = (r.govs || []).filter(function (g) { return MAP.cent[g]; }); if (!gs.length) return;
      var x = 0, y = 0; gs.forEach(function (g) { x += MAP.cent[g][0]; y += MAP.cent[g][1]; }); x /= gs.length; y /= gs.length;
      if (gs.length === 1 && gs[0] === 'damascus') { x -= 40; y += 28; }
      var o = S.byId(p.regions, r.id);
      h += '<text x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '">' + (o && o.casesTotal > 0.5 ? fmt(o.casesTotal) : '–') + '</text>';
      h += '<text class="sub" x="' + x.toFixed(0) + '" y="' + (y + 16).toFixed(0) + '">' + (o && o.tripsTotal > 0.5 ? fmt(o.tripsTotal) + ' ' + (o.tripsTotal > 1.5 ? t('tripsN') : t('trip1')) : esc(t('noService'))) + '</text>';
    });
    if (MAP.cent.damascus) h += '<circle cx="' + MAP.cent.damascus[0] + '" cy="' + MAP.cent.damascus[1] + '" r="6" fill="var(--fg)" stroke="var(--card)" stroke-width="2"><title>' + esc(t('depot')) + '</title></circle>';
    h += '</svg><div class="legend"><span>' + esc(t('legend')) + ':</span><span><i style="background:var(--good)"></i>&gt; 90%</span><span><i style="background:var(--warn)"></i>50–90%</span><span><i style="background:var(--bad)"></i>&lt; 50%</span><span><i style="background:var(--line)"></i>' + esc(t('noService')) + '</span><span>● ' + esc(t('depot')) + '</span></div>';
    return h;
  }
  function tripsText(o) { var d = D(), parts = []; for (var v in o.trips) if (o.trips[v] > 0.5) parts.push(fmt(o.trips[v]) + ' ' + nm(d.trucks[v].name)); return parts.join(' · ') || '–'; }
  function opsRow(name, text, barHtml) { return '<div class="opsrow"><div class="opsname">' + esc(name) + '</div>' + barHtml + '<div class="opstext small">' + esc(text) + '</div></div>'; }
  function viewDetails() {
    var p = planNow(), d = D(), h = '';
    if (!p || p.status !== 'optimal') return '<p class="muted">' + esc(stageText()) + '</p>';
    // Make
    h += '<section><h2>' + esc(t('make')) + '</h2><div class="scroll"><table class="plan"><thead><tr><th>' + esc(t('product')) + '</th><th class="num">' + esc(t('units')) + '</th><th class="num">' + esc(t('cases')) + '</th><th>' + esc(t('line')) + '</th><th class="num">' + esc(t('shipped')) + '</th><th class="num">' + esc(t('coldRoom')) + '</th></tr></thead><tbody>';
    p.products.forEach(function (pr) { var pd = S.byId(d.products, pr.id); if (!pd) return; h += '<tr><td>' + esc(nm(pd.name)) + (pd.line && !pr.runs ? '<div class="muted small">' + esc(t('notRun')) + '</div>' : '') + (!pd.line ? '<div class="muted small">' + esc(t('boughtIn')) + ': ' + fmt(pr.bought) + '</div>' : '') + '</td><td class="num strong">' + (pd.line ? fmt(pr.units) : '–') + '</td><td class="num">' + (pd.line ? fmt(pr.made) : '–') + '</td><td>' + esc(pd.line ? nm(d.lines[pd.line].name) : '') + '</td><td class="num">' + fmt(pr.shipped) + '</td><td class="num">' + fmt(pr.inv) + '</td></tr>'; });
    h += '</tbody></table></div><div class="ops" style="margin-top:.75rem">';
    for (var L in p.lines) { var l = p.lines[L], used = l.hours + l.setup; h += opsRow(nm(d.lines[L].name), fmt(l.hours, 1) + ' + ' + fmt(l.setup, 1) + ' ' + t('setup') + ' / ' + fmt(l.cap) + ' ' + t('hours'), bar(used, l.cap, tone(used / Math.max(1, l.cap)))); }
    h += opsRow(t('labour'), fmt(p.labourHours) + ' / ' + fmt(d.labour.regular) + ' ' + t('hours') + (p.otHours > 0.5 ? ' + ' + fmt(p.otHours) + ' ' + t('overtime') : ''), bar(p.labourHours, d.labour.regular + d.labour.otMax, p.otHours > 0.5 ? 'warn' : 'good'));
    h += opsRow(t('power'), fmt(p.kwh) + ' kWh: ' + fmt(p.gridKwh) + ' ' + t('grid') + (p.genKwh > 0.5 ? ' + ' + fmt(p.genKwh) + ' ' + t('generator') : ''), bar(p.kwh, d.power.grid + d.power.genMax, p.genKwh > 0.5 ? 'warn' : 'good'));
    h += opsRow(t('coldRoom'), fmt(p.coldUsed) + ' / ' + fmt(d.storage.coldCap) + ' ' + t('cases'), bar(p.coldUsed, d.storage.coldCap, tone(p.coldUsed / Math.max(1, d.storage.coldCap))));
    h += '</div></section>';
    // Buy
    var buys = p.materials.filter(function (m) { return m.buy > 0.5 || m.use > 0.5; });
    h += '<section><h2>' + esc(t('buy')) + '</h2>';
    if (!buys.some(function (m) { return m.buy > 0.5; }) && !p.products.some(function (pr) { return pr.bought > 0.5; })) h += '<p class="muted">' + esc(t('nothingToBuy')) + '</p>';
    h += '<div class="scroll"><table><thead><tr><th>' + esc(t('material')) + '</th><th class="num">' + esc(t('have')) + '</th><th class="num">' + esc(t('need')) + '</th><th class="num">' + esc(t('buyCol')) + '</th><th class="num">' + esc(t('spend')) + '</th></tr></thead><tbody>';
    buys.forEach(function (m) { var Mm = d.materials[m.id]; h += '<tr' + (m.buy > 0.5 ? ' class="hl"' : '') + '><td>' + esc(nm(Mm.name)) + ' <span class="muted small">' + esc(Mm.unit) + '</span></td><td class="num">' + fmt(m.have) + '</td><td class="num">' + fmt(m.use) + '</td><td class="num strong">' + (m.buy > 0.5 ? fmt(m.buy) : '–') + '</td><td class="num">' + (m.buy > 0.5 ? money(m.spend) : '–') + '</td></tr>'; });
    p.products.forEach(function (pr) { var pd = S.byId(d.products, pr.id); if (pd && !pd.line && pr.bought > 0.5) h += '<tr class="hl"><td>' + esc(nm(pd.name)) + ' <span class="muted small">' + esc(t('boughtIn')) + '</span></td><td class="num">' + fmt(pd.open) + '</td><td class="num">' + fmt(pr.shipped) + '</td><td class="num strong">' + fmt(pr.bought) + '</td><td class="num">' + money(pr.bought * pd.buyCost) + '</td></tr>'; });
    h += '</tbody></table></div></section>';
    // Ship
    h += '<section><h2>' + esc(t('ship')) + '</h2><div class="map">' + mapSvg(p) + '</div>';
    h += '<div class="scroll" style="margin-top:.75rem"><table class="plan"><thead><tr><th>' + esc(t('region')) + '</th><th>' + esc(t('trips')) + '</th><th class="num">' + esc(t('cases')) + '</th><th>' + esc(t('load')) + '</th><th>' + esc(t('fill')) + '</th><th class="num">' + esc(t('sales')) + '</th><th class="num">' + esc(t('freight')) + '</th><th class="num">' + esc(t('cod')) + '</th><th class="num">' + esc(t('credit')) + '</th></tr></thead><tbody>';
    p.regions.forEach(function (o) {
      var r = S.byId(d.regions, o.id); if (!r) return;
      var list = d.products.filter(function (pd) { return o.cases[pd.id] > 0.5; }).map(function (pd) { return fmt(o.cases[pd.id]) + ' ' + nm(pd.name).split(' (')[0]; }).join(' · ');
      h += '<tr' + (o.tripsTotal < 0.5 ? ' class="muted"' : '') + '><td><b>' + esc(nm(r.name)) + '</b><div class="muted small">' + fmt(r.hours) + ' ' + t('hours') + ' · ' + fmt(r.km) + ' ' + t('km') + '</div></td><td class="tripcol">' + esc(tripsText(o)) + '</td><td class="num strong">' + fmt(o.casesTotal) + '<div class="muted small caselist">' + esc(list) + '</div></td><td class="w">' + bar(o.loadFactor, 1, o.loadFactor > 0.6 ? 'good' : 'warn') + '<span class="small">' + (o.tripsTotal > 0.5 ? pct(o.loadFactor) + ' · ' + fmt(o.kg) + ' kg' : '') + '</span></td><td class="w">' + bar(o.fill, 1, fillTone(o.fill)) + '<span class="small">' + pct(o.fill) + (o.short > 0.5 ? ' <b class="bad-t">−' + fmt(o.short) + ' ' + esc(t('promised')) + '</b>' : '') + '</span></td><td class="num">' + money(o.revenue) + '</td><td class="num">' + money(o.freight) + '</td><td class="num">' + money(o.cashIn) + '</td><td class="num">' + money(o.credit) + '</td></tr>';
    });
    h += '</tbody></table></div></section>';
    // Who goes without
    var cutsP = p.products.filter(function (pr) { return pr.cuts.length; });
    h += '<section><h2>' + esc(t('without')) + '</h2><p class="muted">' + esc(t('withoutHint')) + '</p>';
    if (!cutsP.length) h += '<p>' + esc(t('noCuts')) + '</p>';
    h += '<div class="cuts">';
    cutsP.forEach(function (pr) { var pd = S.byId(d.products, pr.id); if (!pd) return; h += '<div class="cut"><b>' + esc(nm(pd.name)) + '</b><div class="small muted">' + fmt(pr.open + pr.made + pr.bought) + ' ' + t('avail') + ' · ' + fmt(pr.demand) + ' ' + t('demanded') + ' · ' + fmt(pr.shipped) + ' ' + t('shipped') + '</div>' + bar(pr.shipped, pr.demand, fillTone(pr.demand > 0 ? pr.shipped / pr.demand : 1)) + '<ul>'; pr.cuts.forEach(function (c) { var r = S.byId(d.regions, c.region); h += '<li>' + esc(nm(r && r.name)) + ': −' + fmt(c.cut) + (c.promised > 0.5 ? ' <b class="bad-t">(' + fmt(c.promised) + ' ' + esc(t('promised')) + ')</b>' : '') + '</li>'; }); h += '</ul></div>'; });
    h += '</div></section>';
    // Fleet
    h += '<section><h2>' + esc(t('fleet')) + '</h2><div class="ops">';
    for (var v in p.trucks) { var tk = p.trucks[v], lf = tk.kgCap > 0 ? tk.kg / tk.kgCap : 0; h += opsRow(nm(d.trucks[v].name) + ' × ' + fmt(d.trucks[v].count), fmt(tk.hours) + ' / ' + fmt(tk.cap) + ' ' + t('hours') + ' · ' + fmt(tk.trips) + ' ' + t('tripsN') + (tk.trips > 0.5 ? ' · ' + pct(lf) + ' ' + t('loadFactor') : ''), bar(tk.hours, tk.cap, tone(tk.hours / Math.max(1, tk.cap)))); }
    h += '</div></section>';
    // Department comparison
    h += '<section><h2>' + esc(t('deptCompare')) + '</h2><p class="muted">' + esc(t('deptCompareHint')) + '</p>';
    if (!R.dp) h += '<p class="muted">' + esc(t('computing')) + '</p>';
    else {
      var rows = [['balanced', t('balanced')], ['sales', t('salesRow')], ['production', t('productionRow')], ['fleet', t('fleetRow')], ['finance', t('financeRow')]], base = R.dp.balanced;
      h += '<div class="scroll"><table class="cmp"><thead><tr><th></th><th class="num">' + esc(t('profit')) + '</th><th class="num">' + esc(t('broken')) + '</th><th class="num">' + esc(t('net')) + '</th><th class="num">' + esc(t('vs')) + '</th><th class="num">' + esc(t('sales')) + '</th><th class="num">' + esc(t('cashEnd')) + '</th><th class="num">' + esc(t('credit')) + '</th><th class="num">' + esc(t('km')) + '</th><th class="num">' + esc(t('promises')) + '</th></tr></thead><tbody>';
      rows.forEach(function (rw) { var q = R.dp[rw[0]]; if (!q || q.status !== 'optimal') return; var diff = q.score - base.score; h += '<tr class="' + (rw[0] === 'balanced' ? 'hl' : '') + '"><td>' + esc(rw[1]) + '</td><td class="num">' + money(q.profit) + '</td><td class="num">' + (q.penalty > 0.5 ? '−' + money(q.penalty) : '–') + '</td><td class="num strong">' + money(q.score) + '</td><td class="num ' + (diff < -0.5 ? 'bad-t' : '') + '">' + (rw[0] === 'balanced' ? '' : signed(diff) + ' ' + esc(d.currency)) + '</td><td class="num">' + money(q.revenue) + '</td><td class="num">' + money(q.cashEnd) + '</td><td class="num">' + money(q.credit) + '</td><td class="num">' + fmt(q.km) + '</td><td class="num">' + pct(q.service) + '</td></tr>'; });
      h += '</tbody></table></div>';
    }
    h += '</section>';
    return h;
  }
  function viewMoney() {
    var p = planNow(), d = D(), h = '';
    if (!p || p.status !== 'optimal') return '<p class="muted">' + esc(stageText()) + '</p>';
    var rows = [[t('startCash'), d.cash.available, 'n'], [t('collected'), p.cashIn, 'in'], [t('materials'), -p.purchases, 'out'], [t('boughtGoods'), -p.buyIn, 'out'], [t('otCost'), -p.otCost, 'out'], [t('genCost'), -p.genCost, 'out'], [t('freightCost'), -p.freight, 'out'], [t('endCash'), p.cashEnd, 'end']];
    var mx = Math.max(d.cash.available, p.cashIn, p.cashEnd, 1);
    h += '<section><h2>' + esc(t('moneyTitle')) + '</h2><p class="muted">' + esc(t('moneyHint')) + '</p><div class="flow">';
    rows.forEach(function (r) { if (Math.abs(r[1]) < 0.5 && r[2] === 'out') return; h += '<div class="flowrow ' + r[2] + '"><div class="flowname">' + esc(r[0]) + '</div>' + bar(Math.abs(r[1]), mx, r[2] === 'out' ? 'bad' : r[2] === 'in' ? 'good' : '') + '<div class="flowval ' + (r[1] < 0 ? 'bad-t' : '') + '">' + (r[1] < 0 ? '−' : '') + money(Math.abs(r[1])) + '</div></div>'; });
    h += '</div><p class="small ' + (p.cashEnd < d.cash.buffer ? 'bad-t' : 'muted') + '">' + esc(t('floor', { v: money(d.cash.buffer) })) + '</p></section>';
    h += '<section><h2>' + esc(t('creditOut')) + ': ' + money(p.credit) + '</h2><div class="scroll"><table><thead><tr><th>' + esc(t('region')) + '</th><th class="num">' + esc(t('credit')) + '</th><th class="num">' + esc(t('limit')) + '</th><th></th></tr></thead><tbody>';
    p.regions.forEach(function (o) { var r = S.byId(d.regions, o.id); if (!r || o.credit < 0.5) return; h += '<tr><td>' + esc(nm(r.name)) + '</td><td class="num">' + money(o.credit) + '</td><td class="num">' + money(r.creditLimit) + '</td><td class="w">' + bar(o.credit, r.creditLimit, tone(o.credit / Math.max(1, r.creditLimit))) + '</td></tr>'; });
    h += '</tbody></table></div></section>';
    return h;
  }
  function viewWhatIf() {
    var h = '<p class="muted">' + esc(t('wiHint')) + '</p><div class="scen">';
    Object.keys(M.SCENARIOS).forEach(function (k) { h += '<label class="scenrow' + (scen[k] ? ' on' : '') + '"><input type="checkbox" data-scen="' + k + '"' + (scen[k] ? ' checked' : '') + '><div><b>' + esc(t(k)) + '</b><div class="muted small">' + esc(t(k + 'D')) + '</div></div></label>'; });
    h += '</div>';
    var a = R.plan || R.relaxed, b = R.scen;
    if (!activeScen().length) return h + '<p class="muted">' + esc(t('noScen')) + '</p>';
    if (R.scenBusy || !b || !a) return h + '<p class="muted">' + esc(t('computing')) + '</p>';
    if (b.status !== 'optimal') return h + '<div class="banner bad">' + esc(t('unsolved')) + '</div>';
    function row(label, va, vb, f, lowerIsBetter) { var dd = vb - va, cls = Math.abs(dd) < 0.5 ? '' : ((dd > 0) !== !!lowerIsBetter ? 'good-t' : 'bad-t'); return '<tr><td>' + esc(label) + '</td><td class="num">' + f(va) + '</td><td class="num strong">' + f(vb) + '</td><td class="num ' + cls + '">' + (Math.abs(dd) < 0.5 ? '–' : signed(dd)) + '</td></tr>'; }
    var topA = R.bn && R.bn.length && R.bn[0].tight ? resName(R.bn[0]) : t('nothingBinds'), topB = R.scenBn && R.scenBn.length && R.scenBn[0].tight ? resName(R.scenBn[0]) : t('nothingBinds');
    h += '<div class="scroll"><table class="cmp"><thead><tr><th></th><th class="num">' + esc(t('today')) + '</th><th class="num">' + esc(t('withScen')) + '</th><th class="num">' + esc(t('change')) + '</th></tr></thead><tbody>';
    h += row(t('profit'), a.profit, b.profit, function (v) { return money(v); });
    h += row(t('cashEnd'), a.cashEnd, b.cashEnd, function (v) { return money(v); });
    h += row(t('broken'), a.shortCases, b.shortCases, function (v) { return fmt(v); }, true);
    h += row(t('units'), a.unitsMade, b.unitsMade, function (v) { return fmt(v); });
    h += row(t('trips'), a.trips, b.trips, function (v) { return fmt(v); }, true);
    h += row(t('freight'), a.freight, b.freight, function (v) { return money(v); }, true);
    h += row(t('credit'), a.credit, b.credit, function (v) { return money(v); }, true);
    h += row(t('overtime') + ' (' + t('hours') + ')', a.otHours, b.otHours, function (v) { return fmt(v); }, true);
    h += row(t('generator') + ' (kWh)', a.genKwh, b.genKwh, function (v) { return fmt(v); }, true);
    h += '<tr><td>' + esc(t('inWay')) + '</td><td class="num">' + esc(topA) + '</td><td class="num strong">' + esc(topB) + '</td><td></td></tr>';
    h += '</tbody></table></div>';
    h += '<h3>' + esc(t('ship')) + '</h3><div class="scroll"><table class="cmp"><thead><tr><th>' + esc(t('region')) + '</th><th class="num">' + esc(t('today')) + '</th><th class="num">' + esc(t('withScen')) + '</th><th class="num">' + esc(t('change')) + '</th></tr></thead><tbody>';
    a.regions.forEach(function (ra) { var rb = S.byId(b.regions, ra.id), r = S.byId(D().regions, ra.id); if (rb && r) h += row(nm(r.name) + ' (' + t('cases') + ')', ra.casesTotal, rb.casesTotal, function (v) { return fmt(v); }); });
    h += '</tbody></table></div>';
    return h;
  }

  // ------------------------------------------------------------------ views: departments (GM list)
  function requestText(dp) {
    var list = dp.datasets.map(function (id, i) { var ds = S.DATASETS[id]; return (i + 1) + '. ' + nm(ds.name) + ': ' + nm(ds.why); }).join('\n');
    return t('requestMsg', { d: nm(dp.name), list: list });
  }
  function viewDepts() {
    var h = '<p class="muted">' + esc(t('deptsHint')) + '</p><div class="deptgrid">';
    S.DEPTS.filter(function (dp) { return dp.id !== 'gm'; }).forEach(function (dp) {
      var hi = state.handins[dp.id];
      h += '<div class="dept"><h3>' + esc(nm(dp.name)) + '</h3><p class="small muted">' + esc(nm(dp.why)) + '</p><ul class="small">';
      dp.datasets.forEach(function (id) { var ds = S.DATASETS[id]; h += '<li><b>' + esc(nm(ds.name)) + '</b> <span class="muted">' + esc(nm(ds.why)) + '</span></li>'; });
      h += '</ul><p class="small">' + esc(t('lastHandin')) + ': ' + (hi ? '<b>' + esc(ago(hi.at)) + '</b>' + (hi.by && cloud.names[hi.by] ? ' · ' + esc(t('by', { n: cloud.names[hi.by] })) : '') + (hi.files && hi.files.length ? ' · ' + esc(t('files')) + ': ' + hi.files.map(function (f) { return esc(f.name); }).join(', ') : '') + (hi.note ? '<div class="muted">' + esc(hi.note) + '</div>' : '') : '<span class="warn-t">' + esc(t('missing')) + '</span>') + '</p>';
      h += '<p><button data-act="role" data-role="' + dp.id + '">' + esc(t('openAs', { d: nm(dp.name) })) + '</button> <button class="ghost" data-act="copyreq" data-dept="' + dp.id + '">' + esc(t('ask')) + '</button> <span class="small muted" id="req-' + dp.id + '"></span></p></div>';
    });
    return h + '</div>';
  }

  // ------------------------------------------------------------------ views: a department's hand-in page
  function dsStatus(dept, dsId) { var dr = draft(dept); if (dr.tables[dsId]) return { cls: 'good', text: t('ready1') }; var hi = state.handins[dept]; if (hi && hi.tables && hi.tables[dsId]) return { cls: 'ok', text: t('fromHandin') }; return { cls: 'warn', text: state.isSample ? t('fromExample') : t('unsaved') }; }
  function gridHtml(dept, dsId) {
    var ds = S.DATASETS[dsId], dr = draft(dept), d = D();
    var rows = ui.grid && ui.grid.dept === dept && ui.grid.ds === dsId ? ui.grid.rows : null;
    if (!rows) { rows = (dr.tables[dsId] || ds.extract(d)).map(function (r) { var o = {}; ds.fields.forEach(function (f) { var v = r[f.id]; if (f.type === 'ref') o[f.id] = I.refName(d, f.ref, v, state.lang); else if (f.type === 'pct') o[f.id] = v === undefined ? '' : Math.round(v * 100); else if (f.type === 'bool') o[f.id] = !!v; else if (f.type === 'list') o[f.id] = (v || []).join(', '); else o[f.id] = v === undefined || v === null ? '' : v; }); return o; }); ui.grid = { dept: dept, ds: dsId, rows: rows }; }
    var h = '<div class="scroll"><table class="edit"><thead><tr>';
    ds.fields.forEach(function (f) { h += '<th>' + esc(f.label[state.lang] || f.label.en) + (f.req ? ' *' : '') + '</th>'; });
    h += '<th></th></tr></thead><tbody>';
    rows.forEach(function (r, i) {
      h += '<tr>';
      ds.fields.forEach(function (f) {
        var v = r[f.id];
        if (f.type === 'bool') h += '<td class="c"><input type="checkbox" data-grid="1" data-i="' + i + '" data-f="' + f.id + '"' + (v ? ' checked' : '') + '></td>';
        else if (f.type === 'ref') h += '<td><input type="text" list="dl-' + f.ref + '" data-grid="1" data-i="' + i + '" data-f="' + f.id + '" value="' + esc(v) + '" style="width:11rem"></td>';
        else if (f.type === 'text' || f.type === 'list') h += '<td><input type="text" data-grid="1" data-i="' + i + '" data-f="' + f.id + '" value="' + esc(v) + '"></td>';
        else h += '<td><input type="number" inputmode="decimal" step="any" data-grid="1" data-i="' + i + '" data-f="' + f.id + '" value="' + esc(v) + '"></td>';
      });
      h += '<td><button class="x" data-act="gridrm" data-i="' + i + '" title="' + esc(t('removeRow')) + '">×</button></td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<datalist id="dl-product">' + d.products.map(function (p) { return '<option value="' + esc(nm(p.name)) + '">'; }).join('') + '</datalist><datalist id="dl-region">' + d.regions.map(function (r) { return '<option value="' + esc(nm(r.name)) + '">'; }).join('') + '</datalist><datalist id="dl-material">' + Object.keys(d.materials).map(function (k) { return '<option value="' + esc(nm(d.materials[k].name)) + '">'; }).join('') + '</datalist><datalist id="dl-line">' + Object.keys(d.lines).map(function (k) { return '<option value="' + esc(nm(d.lines[k].name)) + '">'; }).join('') + '</datalist><datalist id="dl-truck">' + Object.keys(d.trucks).map(function (k) { return '<option value="' + esc(nm(d.trucks[k].name)) + '">'; }).join('') + '</datalist>';
    h += '<p>' + (ds.kind === 'table' ? '<button class="ghost" data-act="gridadd">' + esc(t('addRow')) + '</button> ' : '') + '<button data-act="griddone">' + esc(t('doneRows')) + '</button> <button class="ghost" data-act="closeds">' + esc(t('cancel')) + '</button></p>';
    return h;
  }
  function previewHtml(dept, dsId) {
    var pv = previews[dsId]; if (!pv) return '';
    var ds = S.DATASETS[dsId], h = '<div class="preview"><h4>' + esc(t('previewTitle')) + '</h4>';
    if (pv.error) h += '<p class="bad-t">' + esc(pv.error) + '</p>';
    if (pv.busy) h += '<p class="muted">' + esc(t('aiBusy')) + '</p>';
    if (pv.headers && pv.confidence < 1) {
      h += '<p class="warn-t small">' + esc(t('confidenceLow')) + '</p><div class="mapping"><b class="small">' + esc(t('mapping')) + '</b>';
      pv.headers.forEach(function (hd) { h += '<label class="small"><span>' + esc(hd) + '</span><select data-map="' + esc(hd) + '"><option value="">' + esc(t('ignore')) + '</option>' + ds.fields.map(function (f) { return '<option value="' + f.id + '"' + (pv.map[hd] === f.id ? ' selected' : '') + '>' + esc(f.label[state.lang] || f.label.en) + '</option>'; }).join('') + '</select></label>'; });
      h += '</div>';
    }
    if (pv.rows) {
      h += '<p class="small">' + esc(t('rowsFound', { n: pv.rows.length })) + (pv.issues && pv.issues.length ? ' · <span class="warn-t">' + esc(t('issues', { n: pv.issues.length })) + '</span>' : '') + '</p>';
      if (pv.created && pv.created.length) h += '<p class="small warn-t">' + esc(t('newNames', { list: pv.created.map(function (c) { return c.text; }).join(', ') })) + '</p>';
      h += '<div class="scroll"><table class="small"><thead><tr>' + ds.fields.map(function (f) { return '<th>' + esc(f.label[state.lang] || f.label.en) + '</th>'; }).join('') + '</tr></thead><tbody>';
      pv.rows.slice(0, 40).forEach(function (r) { h += '<tr>' + ds.fields.map(function (f) { var v = r[f.id]; if (f.type === 'ref') v = I.refName(pv.D, f.ref, v, state.lang); else if (f.type === 'pct') v = v === undefined ? '' : Math.round(v * 100) + '%'; else if (f.type === 'bool') v = v === undefined ? '' : (v ? '✓' : '–'); else if (Array.isArray(v)) v = v.join(', '); return '<td>' + esc(v === undefined ? '' : v) + '</td>'; }).join('') + '</tr>'; });
      h += '</tbody></table></div>';
    }
    h += '<p>' + (pv.rows && pv.rows.length ? '<button data-act="pvconfirm" data-ds="' + dsId + '">' + esc(t('confirm')) + '</button> ' : '') + (pv.canAI && !pv.busy ? '<button class="ghost" data-act="pvai" data-ds="' + dsId + '">' + esc(t('aiRead')) + '</button> ' : '') + '<button class="ghost" data-act="pvcancel" data-ds="' + dsId + '">' + esc(t('cancel')) + '</button></p></div>';
    return h;
  }
  function viewDept(dept) {
    var dp = S.dept(dept), dr = draft(dept), h = '';
    h += '<h2 class="deptTitle">' + esc(t('handinTitle', { d: nm(dp.name) })) + '</h2><p class="muted">' + esc(nm(dp.why)) + '</p>';
    if (ui.flash) { h += '<div class="banner good">' + esc(ui.flash) + '</div>'; }
    dp.datasets.forEach(function (dsId) {
      var ds = S.DATASETS[dsId], st = dsStatus(dept, dsId), open = ui.open[dsId];
      h += '<div class="ds"><div class="dshead"><div><b>' + esc(nm(ds.name)) + '</b> <span class="pill ' + st.cls + '">' + esc(st.text) + '</span><div class="small muted">' + esc(nm(ds.why)) + '</div></div></div>';
      h += '<div class="dsacts"><button class="' + (open === 'type' ? '' : 'ghost') + '" data-act="opends" data-ds="' + dsId + '" data-mode="type">' + esc(t('typeIt')) + '</button><button class="' + (open === 'paste' ? '' : 'ghost') + '" data-act="opends" data-ds="' + dsId + '" data-mode="paste">' + esc(t('paste')) + '</button><label class="ghost btn">' + esc(t('upload')) + '<input type="file" hidden data-upload="' + dsId + '" accept=".csv,.tsv,.txt,.xlsx,.xls,.json,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,image/*"></label><label class="ghost btn">' + esc(t('photo')) + '<input type="file" hidden data-photo="' + dsId + '" accept="image/*" capture="environment"></label><button class="ghost" data-act="tpl" data-ds="' + dsId + '">' + esc(t('template')) + '</button>' + (ST.caps.downloads ? '<button class="ghost" data-act="tplsave" data-ds="' + dsId + '">' + esc(t('saveTemplate')) + '</button>' : '') + '<span class="small muted" id="tplmsg-' + dsId + '"></span></div>';
      if (open === 'type') h += gridHtml(dept, dsId);
      if (open === 'paste') h += '<textarea data-paste="' + dsId + '" placeholder="' + esc(I.template(D(), ds, state.lang, false)) + '"></textarea><p><button data-act="readpaste" data-ds="' + dsId + '">' + esc(t('readIt')) + '</button> <button class="ghost" data-act="closeds">' + esc(t('cancel')) + '</button></p>';
      h += previewHtml(dept, dsId);
      h += '</div>';
    });
    // Attachments and note
    h += '<div class="ds"><div class="dshead"><div><b>' + esc(t('files')) + '</b><div class="small muted">' + esc(t('attachHint')) + '</div></div></div>';
    if (dr.files.length) h += '<ul class="small">' + dr.files.map(function (f, i) { return '<li>' + esc(f.name) + ' <span class="muted">' + fmt(f.size / 1024) + ' KB · ' + esc(f.where === 'cloud' ? t('cloudStored') : t('devStored')) + '</span> <button class="x" data-act="rmfile" data-i="' + i + '">×</button></li>'; }).join('') + '</ul>';
    h += '<p><label class="ghost btn">' + esc(t('attach')) + '<input type="file" hidden data-attach="1" multiple></label></p>';
    h += '<label class="field"><span>' + esc(t('noteLbl')) + '</span><textarea id="handnote" rows="2">' + esc(dr.note || '') + '</textarea></label></div>';
    h += '<p class="handrow"><button class="big" data-act="handin" data-dept="' + dept + '">' + esc(t('handIn')) + '</button>';
    if (!cloud.on && state.handins[dept]) h += ' <button class="ghost" data-act="handcode" data-dept="' + dept + '">' + esc(t('handCode')) + '</button> <span class="small muted" id="codemsg"></span>';
    h += '</p>' + (!cloud.on ? '<p class="small muted">' + esc(t('handCodeHint')) + '</p>' : '');
    // Their effect
    var p = planNow();
    if (p && p.status === 'optimal') {
      h += '<section><h2>' + esc(t('yourEffect')) + '</h2><section class="tiles">';
      if (dept === 'sales') { h += tile(t('promises'), pct(p.service), t('filled', { v: pct(p.fill) })); h += tile(t('sales'), money(p.revenue), ''); h += tile(t('credit'), money(p.credit), ''); }
      else if (dept === 'production') { for (var L in p.lines) h += tile(nm(D().lines[L].name), pct((p.lines[L].hours + p.lines[L].setup) / Math.max(1, p.lines[L].cap)), fmt(p.lines[L].hours, 0) + ' + ' + fmt(p.lines[L].setup, 1) + ' / ' + fmt(p.lines[L].cap) + ' ' + t('hours')); h += tile(t('units'), fmt(p.unitsMade), ''); }
      else if (dept === 'stores') { h += tile(t('buy'), money(p.purchases), ''); var short = (R.bn || []).filter(function (b) { return (b.kind === 'supply' || b.kind === 'stock') && b.tight; }); h += tile(t('inWay'), short.length ? esc(resName(short[0])) : esc(t('nothingBinds')), ''); }
      else if (dept === 'fleet') { h += tile(t('trips'), fmt(p.trips), fmt(p.km) + ' ' + t('km')); h += tile(t('freight'), money(p.freight), ''); for (var v in p.trucks) h += tile(nm(D().trucks[v].name), pct(p.trucks[v].hours / Math.max(1, p.trucks[v].cap)), fmt(p.trucks[v].trips) + ' ' + t('tripsN')); }
      else if (dept === 'finance') { h += tile(t('cashEnd'), money(p.cashEnd), t('floor', { v: money(D().cash.buffer) })); h += tile(t('credit'), money(p.credit), ''); h += tile(t('profit'), money(p.profit), ''); }
      else if (dept === 'hr') { h += tile(t('labour'), fmt(p.labourHours) + ' ' + t('hours'), fmt(D().labour.regular) + ' ' + t('hours')); h += tile(t('overtime'), fmt(p.otHours) + ' ' + t('hours'), money(p.otCost)); }
      else if (dept === 'utilities') { h += tile(t('power'), fmt(p.kwh) + ' kWh', fmt(p.gridKwh) + ' ' + t('grid')); h += tile(t('generator'), fmt(p.genKwh) + ' kWh', money(p.genCost)); h += tile(t('coldRoom'), fmt(p.coldUsed) + ' / ' + fmt(D().storage.coldCap), ''); }
      h += '</section></section>';
    }
    return h;
  }

  function viewData() {
    var h = '<p class="muted">' + esc(cloud.on ? t('cloudOn') : t('cloudOff')) + '</p>';
    h += '<h3>' + esc(t('receive')) + '</h3><p class="muted small">' + esc(t('receiveHint')) + '</p><textarea id="recvbox" spellcheck="false" placeholder="{ ... }"></textarea><p><button data-act="receive">' + esc(t('loadBtn')) + '</button> <span id="recvmsg" class="small"></span></p>';
    h += '<h3>' + esc(t('dataTitle')) + '</h3><p><button data-act="copyall">' + esc(t('copy')) + '</button> <span id="copymsg" class="muted small"></span></p><textarea id="exportbox" readonly spellcheck="false">' + esc(JSON.stringify({ base: state.base, handins: state.handins, overrides: state.overrides, week: state.week }, null, 1)) + '</textarea>';
    h += '<p class="muted small">' + esc(t('importHint')) + '</p><textarea id="importbox" spellcheck="false" placeholder="{ ... }"></textarea><p><button data-act="importall">' + esc(t('loadBtn')) + '</button> <button class="ghost" data-act="reset">' + esc(t('reset')) + '</button> <span id="importmsg" class="small bad-t"></span></p>';
    h += '<h2>' + esc(t('howTitle')) + '</h2><ol class="how"><li>' + esc(t('how1')) + '</li><li>' + esc(t('how2')) + '</li><li>' + esc(t('how3')) + '</li><li>' + esc(t('how4')) + '</li></ol>';
    return h;
  }

  // ------------------------------------------------------------------ render
  function render() {
    document.documentElement.lang = state.lang; document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr'; document.title = t('title');
    var $ = function (id) { return document.getElementById(id); };
    $('title').textContent = t('title'); $('subtitle').textContent = t('subtitle'); $('langbtn').textContent = t('langBtn'); $('weeklbl').textContent = t('week'); $('iamlbl').textContent = t('iam');
    if (document.activeElement !== $('weekinp')) $('weekinp').value = state.week || '';
    var rs = $('rolesel'), want = S.DEPTS.map(function (dp) { return '<option value="' + dp.id + '">' + esc(nm(dp.name)) + '</option>'; }).join('');
    if (rs.dataset.lang !== state.lang) { rs.innerHTML = want; rs.dataset.lang = state.lang; }
    rs.value = state.role;
    $('cloudchip').textContent = cloud.on ? (state.lang === 'ar' ? 'غرفة مشتركة' : 'Shared room') : (state.lang === 'ar' ? 'هذا الجهاز' : 'This device');
    $('cloudchip').className = 'cloudchip ' + (cloud.on ? 'on' : '');
    var nav = $('nav'), gm = state.role === 'gm';
    nav.hidden = !gm;
    ['home', 'details', 'money', 'whatif', 'depts', 'data'].forEach(function (k) { var el = $('tab-' + k); el.textContent = t(k); el.classList.toggle('on', state.tab === k); });
    var view = $('view'), ae = document.activeElement;
    if (ae && view.contains(ae) && ae.matches('input:not([type=file]):not([type=checkbox]),select,textarea') && !ui.force) return;   // never yank focus from a field
    ui.force = false;
    var key = state.role + '/' + state.tab;
    var wasOpen = view.dataset.view === key ? Array.prototype.map.call(view.querySelectorAll('details'), function (d) { return d.open; }) : null;
    view.dataset.view = key;
    view.innerHTML = !gm ? viewDept(state.role) : state.tab === 'home' ? viewHome() : state.tab === 'details' ? viewDetails() : state.tab === 'money' ? viewMoney() : state.tab === 'whatif' ? viewWhatIf() : state.tab === 'depts' ? viewDepts() : viewData();
    if (wasOpen) Array.prototype.forEach.call(view.querySelectorAll('details'), function (d, i) { if (wasOpen[i] !== undefined) d.open = wasOpen[i]; });
    window.SKY_DEBUG = { worker: !!worker, stage: R.stage, cloud: cloud.on };
  }

  // ------------------------------------------------------------------ import flows
  function startPreview(dsId, grid, opts) {
    var ds = S.DATASETS[dsId], dCopy = S.clone(D());
    var tb, map, conf;
    if (ds.kind === 'single') { var sg = I.singleFromGrid(grid, ds); tb = { headers: sg.headers, rows: sg.rows }; map = sg.map; conf = Object.keys(map).length ? 1 : 0; }
    else { tb = I.gridToTable(grid); var mh = I.matchHeaders(tb.headers, ds); map = mh.map; conf = mh.confidence; }
    var pv = { headers: tb.headers, raw: tb.rows, map: map, confidence: conf, canAI: !!ST.caps.sample, text: opts && opts.text, D: dCopy };
    previews[dsId] = pv; reconvert(dsId);
  }
  function reconvert(dsId) {
    var pv = previews[dsId], ds = S.DATASETS[dsId]; if (!pv || !pv.raw) return;
    pv.D = S.clone(D());
    var cv = I.convertRows(pv.D, ds, pv.raw, pv.map, { create: true });
    pv.rows = cv.rows; pv.issues = cv.issues; pv.created = cv.created;
    ui.force = true; render();
  }
  function previewFromClaude(dsId, input) {
    var ds = S.DATASETS[dsId], pv = previews[dsId] || (previews[dsId] = {}); pv.busy = true; pv.error = null; pv.canAI = false; render();
    ST.extract(I.claudePrompt(ds, state.lang, D()), input).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error('shape');
      var headers = {}; rows.forEach(function (r) { for (var k in r) headers[k] = true; });
      var map = {}; Object.keys(headers).forEach(function (k) { if (ds.fields.some(function (f) { return f.id === k; })) map[k] = k; });
      pv.busy = false; pv.headers = Object.keys(headers); pv.raw = rows; pv.map = map; pv.confidence = 1; reconvert(dsId);
    }).catch(function () { pv.busy = false; pv.error = t('aiFail'); pv.canAI = false; render(); });
  }
  function confirmPreview(dept, dsId) {
    var pv = previews[dsId], ds = S.DATASETS[dsId]; if (!pv || !pv.rows) return;
    var cv = I.convertRows(state.base, ds, pv.raw, pv.map, { create: true });   // same conversion against the real data, so new names exist
    var dr = draft(dept); dr.tables[dsId] = cv.rows; cv.created.forEach(function (c) { dr.created.push(c); });
    previews[dsId] = null; ui.open[dsId] = null; ui.grid = null; touch(); ui.force = true; render();
  }
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = function () { res(window.XLSX); }; s.onerror = function () { rej(new Error('xlsx')); }; document.head.appendChild(s); setTimeout(function () { rej(new Error('xlsx')); }, 15000); });
  }
  function readFileToGrid(file) {
    var name = (file.name || '').toLowerCase();
    if (/\.(xlsx|xls)$/.test(name)) return loadXlsx().then(function (X) { return file.arrayBuffer().then(function (buf) { var wb = X.read(buf, { type: 'array' }); var ws = wb.Sheets[wb.SheetNames[0]]; return X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }).map(function (r) { return r.map(function (c) { return String(c == null ? '' : c).trim(); }); }).filter(function (r) { return r.some(Boolean); }); }); });
    if (/\.json$/.test(name)) return file.text().then(function (tx) { var arr = JSON.parse(tx); if (!Array.isArray(arr)) throw new Error('shape'); var heads = {}; arr.forEach(function (r) { for (var k in r) heads[k] = true; }); var hs = Object.keys(heads); return [hs].concat(arr.map(function (r) { return hs.map(function (k) { return r[k] === undefined ? '' : String(r[k]); }); })); });
    return file.text().then(function (tx) { return I.parseDelimited(tx); });
  }
  function onUpload(dsId, file, isPhoto) {
    var dept = state.role;
    if (!file) return;
    var isImage = /^image\//.test(file.type) || isPhoto;
    ST.putFile(file).then(function (meta) { draft(dept).files.push(meta); touch(); });
    if (isImage) {
      if (ST.caps.sample && ST.caps.images) previewFromClaude(dsId, { images: [file] });
      else { previews[dsId] = { error: t('aiNone'), canAI: false }; ui.force = true; render(); }
      return;
    }
    readFileToGrid(file).then(function (grid) { startPreview(dsId, grid, { text: null }); file.text().then(function (tx) { if (previews[dsId]) previews[dsId].text = tx; }).catch(function () { }); })
      .catch(function (e) { previews[dsId] = { error: String(e && e.message) === 'xlsx' ? t('xlsxNeed') : t('badFile'), canAI: false }; ui.force = true; render(); });
  }

  // ------------------------------------------------------------------ events
  function copyText(text, msgEl) {
    var done = function () { if (msgEl) { msgEl.textContent = t('copied'); setTimeout(function () { msgEl.textContent = ''; }, 2500); } };
    var fallback = function () { try { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); done(); } catch (e) { } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  }
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (el.dataset.grid && ui.grid) { var r = ui.grid.rows[+el.dataset.i]; if (r) r[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; return; }
    if (el.id === 'weekinp') { state.week = el.value; touch(); return; }
    if (el.id === 'handnote') { draft(state.role).note = el.value; touch(); return; }
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el.dataset.scen) { scen[el.dataset.scen] = el.checked; setTimeout(runScenario, 0); return; }
    if (el.id === 'rolesel') { state.role = el.value; state.tab = 'home'; ui.open = {}; ui.grid = null; ui.flash = ''; touch(); render(); return; }
    if (el.dataset.map) { var dsId = null; for (var k in previews) if (previews[k] && previews[k].headers && previews[k].headers.indexOf(el.dataset.map) >= 0) dsId = k; if (!dsId) return; var pv = previews[dsId]; for (var hh in pv.map) if (pv.map[hh] === el.value) delete pv.map[hh]; if (el.value) pv.map[el.dataset.map] = el.value; else delete pv.map[el.dataset.map]; var req = S.DATASETS[dsId].fields.filter(function (f) { return f.req; }); var have = req.filter(function (f) { for (var h2 in pv.map) if (pv.map[h2] === f.id) return true; return false; }); pv.confidence = req.length ? have.length / req.length : 1; reconvert(dsId); return; }
    if (el.dataset.upload) { onUpload(el.dataset.upload, el.files && el.files[0], false); el.value = ''; return; }
    if (el.dataset.photo) { onUpload(el.dataset.photo, el.files && el.files[0], true); el.value = ''; return; }
    if (el.dataset.attach) { Array.prototype.forEach.call(el.files || [], function (f) { ST.putFile(f).then(function (meta) { draft(state.role).files.push(meta); touch(); render(); }); }); el.value = ''; return; }
  });
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act],[data-tab],#langbtn');
    if (!el) return;
    if (el.id === 'langbtn') { state.lang = state.lang === 'ar' ? 'en' : 'ar'; ui.grid = null; touch(); render(); return; }
    if (el.dataset.tab) { state.tab = el.dataset.tab; render(); return; }
    var act = el.dataset.act, dept = state.role, dsId = el.dataset.ds;
    if (act === 'role') { state.role = el.dataset.role; state.tab = 'home'; ui.open = {}; ui.grid = null; ui.flash = ''; touch(); render(); window.scrollTo(0, 0); }
    else if (act === 'decide') {
      var card = (R.cards || []).filter(function (c) { return c.id === el.dataset.card; })[0]; if (!card) return;
      var op = card.options.filter(function (o) { return o.id === el.dataset.opt; })[0]; if (!op) return;
      var tx = cardText(card);
      state.overrides = state.overrides.filter(function (o) { return o.cardId !== card.id; });
      if (op.patches.length) state.overrides.push({ cardId: card.id, optionId: op.id, patches: op.patches, question: tx.q, label: tx.opts[op.id] || op.id, previewText: previewText(op.preview) });
      else state.overrides.push({ cardId: card.id, optionId: op.id, patches: [], question: tx.q, label: tx.opts[op.id] || op.id, previewText: t('pvSame') });
      changed(); render();
    }
    else if (act === 'undo') { state.overrides = state.overrides.filter(function (o) { return o.cardId !== el.dataset.card; }); changed(); render(); }
    else if (act === 'copyreq') { copyText(requestText(S.dept(el.dataset.dept)), document.getElementById('req-' + el.dataset.dept)); }
    else if (act === 'opends') { ui.open = {}; ui.open[dsId] = el.dataset.mode; ui.grid = null; delete previews[dsId]; render(); }
    else if (act === 'closeds') { ui.open = {}; ui.grid = null; render(); }
    else if (act === 'gridadd') { if (ui.grid) { var o = {}; S.DATASETS[ui.grid.ds].fields.forEach(function (f) { o[f.id] = f.type === 'bool' ? false : ''; }); ui.grid.rows.push(o); render(); } }
    else if (act === 'gridrm') { if (ui.grid) { ui.grid.rows.splice(+el.dataset.i, 1); render(); } }
    else if (act === 'griddone') {
      if (!ui.grid) return; var ds = S.DATASETS[ui.grid.ds], map = {}; ds.fields.forEach(function (f) { map[f.id] = f.id; });
      var raw = ui.grid.rows.map(function (r) { var o = {}; ds.fields.forEach(function (f) { o[f.id] = f.type === 'bool' ? (r[f.id] ? 'yes' : 'no') : r[f.id]; }); return o; });
      previews[ui.grid.ds] = { headers: ds.fields.map(function (f) { return f.id; }), raw: raw, map: map, confidence: 1, canAI: false, D: S.clone(D()) };
      var gid = ui.grid.ds; ui.open[gid] = null; ui.grid = null; reconvert(gid);
    }
    else if (act === 'readpaste') { var ta = document.querySelector('textarea[data-paste="' + dsId + '"]'); if (ta && ta.value.trim()) startPreview(dsId, I.parseDelimited(ta.value), { text: ta.value }); }
    else if (act === 'pvconfirm') { confirmPreview(dept, dsId); }
    else if (act === 'pvcancel') { delete previews[dsId]; render(); }
    else if (act === 'pvai') { var pv = previews[dsId]; if (pv && pv.text) previewFromClaude(dsId, { text: pv.text }); else if (pv && pv.raw) previewFromClaude(dsId, { text: JSON.stringify(pv.raw).slice(0, 60000) }); }
    else if (act === 'tpl') { copyText(I.template(D(), S.DATASETS[dsId], state.lang), document.getElementById('tplmsg-' + dsId)); }
    else if (act === 'tplsave') { ST.saveFile(dsId + '.csv', '﻿' + I.toCSV(I.template(D(), S.DATASETS[dsId], state.lang))); }
    else if (act === 'rmfile') { draft(dept).files.splice(+el.dataset.i, 1); touch(); render(); }
    else if (act === 'handin') { handIn(el.dataset.dept); }
    else if (act === 'handcode') { copyText(handinCode(el.dataset.dept), document.getElementById('codemsg')); }
    else if (act === 'receive') { var box = document.getElementById('recvbox'), msg = document.getElementById('recvmsg'); try { var hh2 = JSON.parse(box.value); if (!hh2 || !hh2.dept || !S.dept(hh2.dept)) throw new Error('shape'); applyHandin(hh2, false); changed(); msg.textContent = t('received'); msg.className = 'small good-t'; box.value = ''; } catch (e) { msg.textContent = t('badJson'); msg.className = 'small bad-t'; } }
    else if (act === 'copyall') { copyText(document.getElementById('exportbox').value, document.getElementById('copymsg')); }
    else if (act === 'importall') { var ib = document.getElementById('importbox'), im = document.getElementById('importmsg'); try { var o2 = JSON.parse(ib.value); if (!o2 || !o2.base || !Array.isArray(o2.base.products)) throw new Error('shape'); state.base = S.sanitize(o2.base); state.handins = o2.handins || {}; state.overrides = o2.overrides || []; state.week = o2.week || ''; state.isSample = false; changed(); state.tab = 'home'; render(); } catch (e) { im.textContent = t('badJson'); } }
    else if (act === 'reset') { state.base = S.sampleData(); state.handins = {}; state.overrides = []; state.applied = {}; state.isSample = true; drafts = {}; previews = {}; changed(); state.tab = 'home'; render(); }
  });

  // ------------------------------------------------------------------ go
  load(); startWorker(); render(); compute(); startCloud();
})();
