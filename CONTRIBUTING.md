# Contributing to PlugPence

Thanks for helping! PlugPence is small and friendly to first-time contributors. Look for issues labelled
[**good first issue**](https://github.com/mynk4121/PlugPence/labels/good%20first%20issue).

## Set up

```bash
git clone https://github.com/<your-username>/PlugPence.git
cd PlugPence
npm install
npm test          # 27+ tests, runs in a second
npm run dev       # website at http://localhost:5173
npx netlify dev   # website + MCP server at http://localhost:8888/mcp
```

## Add an appliance in 3 lines

Open [`src/core/appliances.js`](src/core/appliances.js) and add an entry to `APPLIANCES` in the right category.

**Appliances that draw power while on** (cost depends on time):

```js
{ id: "bread-maker", name: "Bread maker", category: "kitchen", kind: "power", watts: 600, typicalMinutes: 180, useLabel: "loaf",
  aliases: ["breadmaker"], tip: "Bake two loaves at once and freeze one." },
```

**Appliances that use a set amount per cycle** (cost depends on the number of uses):

```js
{ id: "steam-mop", name: "Steam mop", category: "home", kind: "cycle", kwhPerUse: 0.4, useLabel: "clean",
  aliases: [], tip: "Mop one room at a time so it doesn't heat up for nothing." },
```

Please use **typical, rounded** figures and mention where they come from in your pull request (for example the
manufacturer's spec sheet or an energy-saving guide). Then run `npm test`: a test checks every appliance has the
fields it needs.

## Update the price cap

Ofgem updates the price cap every three months. Add a row to `PRICE_CAP_PERIODS` in
[`src/core/prices.js`](src/core/prices.js) with the dates, the electricity unit rate and the standing charge from
[Ofgem's price cap page](https://www.ofgem.gov.uk/information-consumers/energy-advice-households/energy-price-cap),
and update the table in the README.

## Add or change an MCP tool

Tools live in [`netlify/lib/tools.mjs`](netlify/lib/tools.mjs) and call the shared maths in
[`src/core/calc.js`](src/core/calc.js), so the website and the MCP server always agree. Add tests for the maths in
`tests/core.test.mjs` and for the tool in `tests/mcp.test.mjs`.

## Pull requests

- Keep each pull request focused on one change.
- Make sure `npm test` passes; GitHub Actions also runs the tests and a production build.
- Use plain, friendly wording in the UI: PlugPence is for everyone, not just developers.

## Ideas

Gas appliances, Economy 7 night rates, regional prices and a Welsh translation are all open issues. New ideas are
welcome too: open an issue first so we can agree on the approach.
