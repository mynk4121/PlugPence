import assert from "node:assert/strict";
import { test } from "node:test";
import { APPLIANCES, findAppliance } from "../src/core/appliances.js";
import {
  applianceInfo,
  compareCosts,
  energyPrice,
  formatMinutes,
  formatMoney,
  householdBreakdown,
  InputError,
  listAppliances,
  runningCost,
  timeForBudget,
  withArticle,
} from "../src/core/calc.js";
import { electricityPrice, PRICE_CAP_PERIODS } from "../src/core/prices.js";

const DEC = "2026-12-06"; // price cap 26.32p/kWh
const JAN = "2027-01-15"; // price cap 32.69p/kWh

test("appliance data is complete and consistent", () => {
  const ids = new Set();
  for (const a of APPLIANCES) {
    assert.ok(!ids.has(a.id), `duplicate id ${a.id}`);
    ids.add(a.id);
    assert.ok(a.name && a.tip && a.useLabel, `missing fields on ${a.id}`);
    if (a.kind === "power") assert.ok(a.watts > 0 && a.typicalMinutes > 0, a.id);
    else assert.ok(a.kind === "cycle" && a.kwhPerUse > 0, a.id);
  }
  assert.ok(APPLIANCES.length >= 30);
});

test("findAppliance matches names, aliases and phrases, but not partial words", () => {
  assert.equal(findAppliance("Kettle").id, "kettle");
  assert.equal(findAppliance("tumble dryer").id, "tumble-dryer");
  assert.equal(findAppliance("my tumble dryer").id, "tumble-dryer");
  assert.equal(findAppliance("hoover").id, "vacuum");
  assert.equal(findAppliance("telly").id, "tv");
  assert.equal(findAppliance("oven").id, "oven");
  assert.equal(findAppliance("air-fryer").id, "air-fryer");
  assert.equal(findAppliance("evening"), undefined); // must not match alias "ev"
  assert.equal(findAppliance(""), undefined);
});

test("price cap switches by date; custom prices are validated", () => {
  assert.equal(electricityPrice({ date: DEC }).unitPence, 26.32);
  assert.equal(electricityPrice({ date: JAN }).unitPence, 32.69);
  const late = electricityPrice({ date: "2027-07-01" });
  assert.equal(late.unitPence, PRICE_CAP_PERIODS.at(-1).unitPence);
  assert.equal(late.outOfDate, true);
  assert.equal(electricityPrice({ pricePerKwh: 24.5 }).unitPence, 24.5);
  assert.throws(() => electricityPrice({ pricePerKwh: 0 }), RangeError);
  assert.throws(() => electricityPrice({ pricePerKwh: 500 }), RangeError);
});

test("formatting", () => {
  assert.equal(formatMoney(0.456), "0.46p");
  assert.equal(formatMoney(3.948), "3.9p");
  assert.equal(formatMoney(118.44), "£1.18");
  assert.equal(formatMoney(12345), "£123");
  assert.equal(formatMinutes(3), "3 min");
  assert.equal(formatMinutes(152), "2 hr 32 min");
  assert.equal(formatMinutes(480), "8 hr");
  assert.equal(withArticle("Electric oven"), "an electric oven");
  assert.equal(withArticle("Kettle"), "a kettle");
});

test("running_cost: kettle boil = 3 kW × 3 min × 26.32p", () => {
  const r = runningCost({ appliance: "kettle", date: DEC });
  assert.equal(r.kwh, 0.15);
  assert.equal(r.costPence, 3.95); // 0.15 × 26.32 = 3.948
  assert.equal(r.cost, "3.9p");
});

test("running_cost: custom minutes, watts, price and weekly totals", () => {
  const r = runningCost({ appliance: "fan heater", minutes: 180, watts: 2500, pricePerKwh: 30, timesPerWeek: 5 });
  assert.equal(r.kwh, 7.5); // 2.5 kW × 3 h
  assert.equal(r.costPence, 225);
  assert.equal(r.totals.perWeekPence, 1125);
  assert.equal(r.totals.perYearPence, 58500);
  assert.match(r.assumptions.join(" "), /Your power of 2500 W/);
});

test("running_cost: cycle appliances cost per load", () => {
  const r = runningCost({ appliance: "tumble dryer", uses: 2, date: DEC });
  assert.equal(r.kwh, 9);
  assert.equal(r.costPence, 236.88);
  assert.equal(r.cost, "£2.37");
});

test("running_cost: oven includes preheating", () => {
  const r = runningCost({ appliance: "oven", minutes: 20, date: DEC });
  // 2 kW × 1/3 h = 0.6667 kWh + 0.3 kWh preheat
  assert.equal(r.kwh, 0.967);
});

test("running_cost: unknown appliance gives a helpful error", () => {
  assert.throws(() => runningCost({ appliance: "flux capacitor" }), (e) => e instanceof InputError && /don't know/.test(e.message));
  assert.throws(() => runningCost({ appliance: "kettle", minutes: -5 }), InputError);
});

test("compare_costs: air fryer beats the oven for 20 minutes", () => {
  const c = compareCosts({ appliances: ["oven", "air fryer"], minutes: 20, timesPerWeek: 7, date: DEC });
  assert.equal(c.cheapest, "Air fryer");
  assert.equal(c.ranked[0].costPence, 13.16); // 0.5 kWh × 26.32
  assert.equal(c.ranked[1].costPence, 25.44); // 0.9667 kWh × 26.32
  assert.equal(c.saving.perUsePence, 12.28);
  assert.equal(c.saving.versus, "Electric oven");
  assert.ok(c.saving.perYear.startsWith("£"));
});

test("compare_costs: per-item minutes and validation", () => {
  const c = compareCosts({ appliances: [{ appliance: "air fryer", minutes: 15 }, { appliance: "oven", minutes: 30 }], date: DEC });
  assert.equal(c.ranked[0].minutes, 15);
  assert.throws(() => compareCosts({ appliances: ["kettle"] }), InputError);
  assert.throws(() => compareCosts({ appliances: ["a", "b", "c", "d", "e"] }), InputError);
});

test("time_for_budget: £1 of oil radiator and tumble dryer", () => {
  const t = timeForBudget({ appliance: "oil radiator", budgetPounds: 1, date: DEC });
  assert.equal(t.duration, "2 hr 32 min"); // (100 / 26.32) kWh ÷ 1.5 kW = 2.533 h
  const d = timeForBudget({ appliance: "tumble dryer", budgetPounds: 1, date: DEC });
  assert.equal(d.uses, 0.8);
  assert.throws(() => timeForBudget({ appliance: "kettle" }), InputError);
});

test("household_breakdown ranks appliances and totals the year", () => {
  const h = householdBreakdown({
    items: [
      { appliance: "kettle", uses: 1, timesPerWeek: 35 },
      { appliance: "tumble dryer", timesPerWeek: 3 },
      { appliance: "tv", minutes: 240, timesPerWeek: 7 },
    ],
    date: DEC,
  });
  assert.equal(h.biggest, "Tumble dryer"); // 4.5 kWh × 3 × 52 = 702 kWh
  const shares = h.items.reduce((s, i) => s + i.sharePercent, 0);
  assert.ok(Math.abs(shares - 100) < 0.5);
  assert.ok(h.total.perYear.startsWith("£"));
  assert.throws(() => householdBreakdown({ items: [] }), InputError);
});

test("list_appliances and appliance_info", () => {
  const all = listAppliances();
  assert.equal(all.appliances.length, APPLIANCES.length);
  const kitchen = listAppliances({ category: "kitchen" });
  assert.ok(kitchen.appliances.every((a) => a.category === "Kitchen"));
  assert.throws(() => listAppliances({ category: "garage" }), InputError);
  const info = applianceInfo({ appliance: "dishwasher", date: DEC });
  assert.equal(info.typicalKwhPerUse, 1.05);
  assert.ok(info.tip.length > 10);
});

test("energy_price reports the current cap and the next change", () => {
  const p = energyPrice({ date: DEC });
  assert.equal(p.pencePerKwh, 26.32);
  assert.equal(p.standingChargePencePerDay, 54.83);
  assert.deepEqual(p.nextChange, { from: "2027-01-01", pencePerKwh: 32.69 });
  assert.equal(energyPrice({ date: JAN }).nextChange, undefined);
});
