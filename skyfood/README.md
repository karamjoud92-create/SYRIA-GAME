# Sky Food Decision Desk and Sky Joud Distribution Desk

Two weekly decision tools on one solver. **The plant** (`dist/index.html`) is for a food plant (cheese and mouneh). Each department enters its limits;
one optimizer finds the week's plan with the highest contribution that breaks none of them, then
shows which limit is actually binding and what each department's instinct would have cost.
Bilingual (Arabic default, English), one self-contained HTML file, works offline, saves on the device.

It is a separate product from the game in this repository. It shares nothing with it but the
repository and the habit of keeping engine and screen apart.

**The trucks** (`dist/distribution.html`) is for the distribution arm: a depot, regions with orders at
regional prices, truck types with hours and capacity (cheese rides refrigerated only), credit lines per
region, cash on delivery against fuel. It decides how many trips of which truck go to each region with
what, who goes without when stock is short, and shows the week on the governorate map.

## Run
- `npm run sky` builds both pages, runs the engine checks (`skyfood/test.js`, `skyfood/test-dist.js`) and
  the browser smoke tests (`skyfood/tools/smoke.mjs`, `skyfood/tools/smoke-dist.mjs`; Playwright is
  pre-installed here, or `npm i -D playwright`).
- Open `skyfood/dist/index.html` or `skyfood/dist/distribution.html` in any browser. Nothing else is needed.

## Layout
- `src/engine.js` — pure logic, no DOM. Its own two-phase simplex (Bland's rule) plus branch and bound for
  the one yes/no per product (does it run this week, paying its changeover hours). `buildModel` turns the
  data into columns and rows; `evaluate` turns a solution into what a GM reads; `bottlenecks` relaxes each
  resource by 10% and re-plans; `departmentPlans` runs the week under four objectives; `SCENARIOS` are the
  what-ifs. Also runs in Node (`module.exports`).
- `src/dist-engine.js` — the distribution model on the same simplex, plus a general-integer branch and
  bound for trips: best-first, three rounding incumbents and a dive, a node cap so the page never hangs,
  then a ±1-trip local search. When the search is not proven optimal the page says so and by how much
  at most. Bottlenecks use the relaxation (one LP each) and the department plans a smaller budget.
- `src/app.js`, `src/dist-app.js` — the screens. All text in `T.en` / `T.ar`. Inputs carry `data-path`.
- `src/shell.html`, `src/dist-shell.html`, `src/styles.css` — frame and shared CSS. `build.js` inlines
  everything (function-form `replace`); the distribution page also inlines the game's `mapdata.js`.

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

## The distribution model, in one paragraph
Variables: cases per product per region per truck type, trips per region per truck type (whole numbers),
shortfall against committed cases. Rows: depot stock per product, demand ceilings, soft commitments, load
per region and truck type (kg on board within capacity times trips), hours per truck type, credit per region
(the share not paid on delivery within the line), and cash (fuel, road fees and driver hours paid from cash
in hand plus what is collected on delivery). Objective: margin over cost of goods minus freight minus half
the price of every committed case not delivered. Department plans: Sales promises everyone, Fleet drives
the fewest kilometres that keep the promises, Finance sells only to customers who pay on delivery.

## Honest limits
- Every figure in `sampleData()` is an example. The tool says so until the first edit.
- One week, one period. No multi-week planning, no shelf-life ageing, no receivables timing beyond the
  cash figure the user enters.
- It optimises what it is told. A wrong constraint produces a confident wrong plan.
- Saved in `localStorage` keys `skyfood-desk-v1` and `skyjoud-dist-v1`; copy/paste JSON under Data to move it between devices.
- The distribution search is capped for speed; a plan a few percent better can exist and the page says so.
- One depot, one week, no multi-stop routing inside a region, no driver rest rules, no return loads.
