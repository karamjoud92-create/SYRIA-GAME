# Sky Food Decision Desk

A weekly decision tool for a food plant (cheese and mouneh). Each department enters its limits;
one optimizer finds the week's plan with the highest contribution that breaks none of them, then
shows which limit is actually binding and what each department's instinct would have cost.
Bilingual (Arabic default, English), one self-contained HTML file, works offline, saves on the device.

It is a separate product from the game in this repository. It shares nothing with it but the
repository and the habit of keeping engine and screen apart.

## Run
- `npm run sky` builds `skyfood/dist/index.html`, runs the engine checks (`skyfood/test.js`) and the
  browser smoke test (`skyfood/tools/smoke.mjs`, needs the pre-installed Playwright or `npm i -D playwright`).
- Open `skyfood/dist/index.html` in any browser. Nothing else is needed.

## Layout
- `src/engine.js` — pure logic, no DOM. Its own two-phase simplex (Bland's rule) plus branch and bound for
  the one yes/no per product (does it run this week, paying its changeover hours). `buildModel` turns the
  data into columns and rows; `evaluate` turns a solution into what a GM reads; `bottlenecks` relaxes each
  resource by 10% and re-plans; `departmentPlans` runs the week under four objectives; `SCENARIOS` are the
  what-ifs. Also runs in Node (`module.exports`).
- `src/app.js` — the screen. All text in `T.en` / `T.ar`. Inputs carry `data-path` into the data object.
- `src/shell.html` — CSS and frame. `build.js` inlines the two scripts (function-form `replace`).

## The model, in one paragraph
Variables: produce per product, sell per product per channel, buy per material, overtime hours,
generator kWh, end inventory, shortfall against committed orders, run/no-run per product. Rows:
material balance and supplier limits, line hours including changeovers, labour and overtime cap,
power with base load and generator cap, stock balance, demand ceilings, soft commitments, cold storage,
domestic and export shipping capacity, and cash above the buffer. Objective: revenue minus materials at
buying price, freight, overtime, fuel and holding, minus half the price of every committed unit not
delivered. Cash is a constraint, profit is the objective; the gap between them is the point.

Department plans: Sales promises every customer (every demand becomes a commitment), Production
maximises units and hates changeovers, Finance forbids overtime and generator and spends half the cash.
All four are judged by the same economics.

## Honest limits
- Every figure in `sampleData()` is an example. The tool says so until the first edit.
- One week, one period. No multi-week planning, no shelf-life ageing, no receivables timing beyond the
  cash figure the user enters.
- It optimises what it is told. A wrong constraint produces a confident wrong plan.
- Saved in `localStorage` key `skyfood-desk-v1`; copy/paste JSON under Data to move it between devices.
