# Sky Control Room

The whole company, one week, one plan. Built for a food manufacturer and distributor (Sky Food, Sky Joud):
a plant with lines and recipes, a store with materials, a depot, a fleet, regions with orders and credit
lines, and cash. One optimizer turns all of it into the week's plan; the GM sees one page in plain words;
each department has a short "what we need from you" page and hands in by typing, pasting from Excel,
uploading a sheet, or photographing it. Arabic first, English a tap away. One self-contained file.

## Run
- `node skyfood/os/build.js` writes `skyfood/dist/control.html`.
- `node skyfood/os/test-lp.js`, `test-model.js`, `test-import.js`: solver, company model, importer.
- `node skyfood/os/tools/smoke-os.mjs`: a real browser, desktop and phone, both languages: plan, decision cards,
  hand-ins by paste, upload and typing, hand-in codes, what-ifs. `npm run sky` runs everything in `skyfood/`.

## What the GM sees
1. The week in one sentence, three numbers (profit, cash on Friday, promises kept) and what is in the way.
2. **What is in the way**: from the duals of the plan, the value of 10% more of each limit, the top ones
   confirmed by re-planning. Physical and money limits first; "more buyers" last.
3. **Decisions for you**: two to four cards built from the plan itself (a credit line that binds, a scarce
   product and who gets it, a far region and whether to send the truck, a rush order, a loss-making promise,
   a shift on a full line, overtime, the generator). Every option is pre-planned and shows what it does to
   profit, cash, promises and credit. A chosen option becomes an override on the data and can be undone.
4. Who has handed in. Then tabs: Make & ship (plant, buying, map, dispatch board, who goes without, fleet,
   "if one department ran the week"), Money (the week in cash), What if, Departments, Data.

## What a department sees
Its own list of datasets with a plain reason for each, status (example figures / from your last hand-in /
ready), and four ways in. Nothing counts until the preview is confirmed. Unknown names (a new region, a new
product) are created and announced. Documents of any kind can be attached. "Hand in" applies the numbers to
the company and re-plans; without a shared room, a hand-in travels as a code pasted under Data → Receive.

## Where things live
- `src/lp.js` — two-phase simplex with duals; `solveMIP`: relaxation → rounding and dive incumbents →
  best-first branch and bound → ±1 local search, all within an LP budget, with a stated optimality gap.
- `src/schema.js` — departments, the 15 datasets (fields with Arabic/English synonyms, `extract`, `apply`),
  name resolution, the example company.
- `src/model.js` — the integrated model (cases throughout; production in units per 1000 converted per case),
  evaluation, bottlenecks from duals, department plans, scenarios, decision cards and patches.
- `src/import.js` — CSV/TSV parsing, header matching, typed conversion, templates, the prompt for Claude.
- `src/store.js` — localStorage and IndexedDB always; claude.ai `db`, `user`, `assets`, `sample`, `downloads`
  when the page is published with them and the viewer may use them. Everything degrades to one device.
- `src/worker.js` — the solver in a Web Worker (from a blob of the same source), inline fallback.
- `src/app.js` — the screen. All text in `T.en` / `T.ar`.

## Honest limits
- The example company is invented. The page says so until the first hand-in.
- One week, one depot, no multi-week stock or receivables ageing, no routing inside a region.
- The integer search is budgeted; the page states the possible gap. Previews on decision cards use the
  relaxation (trips as fractions) and are marked as such by their own small differences from the final plan.
- Reading photos and odd spreadsheets needs Claude in the claude.ai viewer; otherwise paste or type.
- Excel files need one online load of the reader; CSV works offline.
