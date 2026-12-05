// The maths behind PlugPence. Pure functions: no network, no randomness.
// Shared by the website and the MCP server, so both always give the same answer.
import { APPLIANCES, CATEGORIES, findAppliance, suggestAppliances } from "./appliances.js";
import { electricityPrice, nextPriceChange, round } from "./prices.js";

export class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = "InputError";
  }
}

const LIMITS = {
  minutes: [0.1, 60 * 24 * 7], // up to a week of continuous use
  uses: [0.1, 1000],
  watts: [1, 15000],
  timesPerWeek: [0, 200],
  budgetPounds: [0.01, 10000],
};

function checkNumber(value, name, label = name) {
  if (value === undefined || value === null) return undefined;
  const n = Number(value);
  const [min, max] = LIMITS[name];
  if (!Number.isFinite(n) || n < min || n > max) {
    throw new InputError(`${label} must be a number between ${min} and ${max}.`);
  }
  return n;
}

/** Format pence as "8.4p" (under £1) or "£1.23" / "£123" (larger amounts). */
export function formatMoney(pence) {
  const p = Number(pence);
  if (!Number.isFinite(p)) return "–";
  if (Math.abs(p) < 1) return `${round(p, 2)}p`;
  if (Math.abs(p) < 100) return `${round(p, 1)}p`;
  const pounds = p / 100;
  return Math.abs(pounds) >= 100 ? `£${Math.round(pounds).toLocaleString("en-GB")}` : `£${pounds.toFixed(2)}`;
}

/** "a kettle", "an electric heater", "an air fryer". */
export function withArticle(noun) {
  const n = String(noun).toLowerCase();
  return `${/^[aeiou]/.test(n) ? "an" : "a"} ${n}`;
}

/** Human-friendly duration: "3 min", "1 hr 30 min", "8 hr". */
export function formatMinutes(minutes) {
  const total = Math.round(minutes);
  if (total < 1) return `${round(minutes * 60, 0)} sec`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m} min`;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export function resolveAppliance(query) {
  const appliance = findAppliance(query);
  if (!appliance) {
    const suggestions = suggestAppliances(query);
    throw new InputError(
      `I don't know an appliance called "${query}".` +
        (suggestions.length ? ` Did you mean: ${suggestions.join(", ")}?` : " Use list_appliances to see what I know, or give the watts from the appliance's label.") ,
    );
  }
  return appliance;
}

/**
 * Energy (kWh) for one appliance.
 * - power appliances: watts × hours (minutes given, else uses × typical minutes)
 * - cycle appliances: kWh per use × uses
 */
export function energyFor(appliance, { minutes, uses, watts } = {}) {
  const m = checkNumber(minutes, "minutes");
  const u = checkNumber(uses, "uses");
  const w = checkNumber(watts, "watts");
  const assumptions = [];

  if (appliance.kind === "cycle") {
    const count = u ?? 1;
    if (m !== undefined) assumptions.push(`Time doesn't apply to a ${appliance.name.toLowerCase()}, so I've costed ${count} ${appliance.useLabel}${count === 1 ? "" : "s"}.`);
    if (w !== undefined) assumptions.push("Watts don't apply to per-cycle appliances, so the typical energy per cycle was used.");
    assumptions.push(`Typical ${appliance.kwhPerUse} kWh per ${appliance.useLabel}.`);
    return { kwh: appliance.kwhPerUse * count, uses: count, minutes: undefined, watts: undefined, assumptions };
  }

  const power = w ?? appliance.watts;
  const count = u ?? (m === undefined ? 1 : undefined);
  const totalMinutes = m ?? (count ?? 1) * appliance.typicalMinutes;
  let kwh = (power / 1000) * (totalMinutes / 60);
  assumptions.push(w === undefined ? `Typical power of ${power} W.` : `Your power of ${power} W.`);
  if (m === undefined) assumptions.push(`Typical ${appliance.typicalMinutes} min per ${appliance.useLabel}.`);
  if (appliance.extraKwhPerUse) {
    const extraUses = count ?? 1;
    kwh += appliance.extraKwhPerUse * extraUses;
    assumptions.push(appliance.note);
  } else if (appliance.note) {
    assumptions.push(appliance.note);
  }
  return { kwh, uses: count, minutes: totalMinutes, watts: power, assumptions };
}

function periodTotals(pencePerUse, timesPerWeek) {
  if (timesPerWeek === undefined) return undefined;
  const week = pencePerUse * timesPerWeek;
  return {
    timesPerWeek,
    perWeekPence: round(week, 2),
    perMonthPence: round((week * 52) / 12, 2),
    perYearPence: round(week * 52, 2),
  };
}

function priceInfo(price) {
  return {
    pencePerKwh: price.unitPence,
    basis: price.label,
    ...(price.outOfDate ? { warning: "The built-in price cap figures may be out of date. Enter your own price per kWh for an exact answer." } : {}),
  };
}

// ---------- Tool 1: running_cost ----------
export function runningCost({ appliance, minutes, uses, watts, timesPerWeek, pricePerKwh, date } = {}) {
  const a = resolveAppliance(appliance);
  const price = electricityPrice({ date, pricePerKwh });
  const tpw = checkNumber(timesPerWeek, "timesPerWeek", "times_per_week");
  const energy = energyFor(a, { minutes, uses, watts });
  const pence = energy.kwh * price.unitPence;

  return {
    appliance: a.name,
    applianceId: a.id,
    kind: a.kind,
    minutes: energy.minutes === undefined ? undefined : round(energy.minutes, 1),
    uses: energy.uses,
    watts: energy.watts,
    kwh: round(energy.kwh, 3),
    costPence: round(pence, 2),
    cost: formatMoney(pence),
    totals: periodTotals(pence, tpw),
    price: priceInfo(price),
    assumptions: energy.assumptions,
    tip: a.tip,
  };
}

// ---------- Tool 2: compare_costs ----------
export function compareCosts({ appliances, minutes, uses, timesPerWeek, pricePerKwh, date } = {}) {
  if (!Array.isArray(appliances) || appliances.length < 2 || appliances.length > 4) {
    throw new InputError("Give between 2 and 4 appliances to compare.");
  }
  const tpw = checkNumber(timesPerWeek, "timesPerWeek", "times_per_week");
  const price = electricityPrice({ date, pricePerKwh });

  const rows = appliances.map((item) => {
    const spec = typeof item === "string" ? { appliance: item } : item ?? {};
    const r = runningCost({
      appliance: spec.appliance,
      minutes: spec.minutes ?? minutes,
      uses: spec.uses ?? uses,
      watts: spec.watts,
      pricePerKwh: price.unitPence,
    });
    return { ...r, price: undefined, tip: undefined };
  });

  const ranked = [...rows].sort((x, y) => x.costPence - y.costPence);
  const cheapest = ranked[0];
  const result = ranked.map((r) => ({
    appliance: r.appliance,
    minutes: r.minutes,
    uses: r.uses,
    kwh: r.kwh,
    costPence: r.costPence,
    cost: r.cost,
    extraVsCheapestPence: round(r.costPence - cheapest.costPence, 2),
    totals: periodTotals(r.costPence, tpw),
    assumptions: r.assumptions,
  }));

  const mostExpensive = ranked.at(-1);
  const savingPerUse = mostExpensive.costPence - cheapest.costPence;
  return {
    cheapest: cheapest.appliance,
    ranked: result,
    saving: {
      perUsePence: round(savingPerUse, 2),
      perUse: formatMoney(savingPerUse),
      ...(tpw !== undefined ? { perYear: formatMoney(savingPerUse * tpw * 52), perYearPence: round(savingPerUse * tpw * 52, 2) } : {}),
      versus: mostExpensive.appliance,
    },
    price: priceInfo(price),
  };
}

// ---------- Tool 3: time_for_budget ----------
export function timeForBudget({ appliance, budgetPounds, watts, pricePerKwh, date } = {}) {
  const a = resolveAppliance(appliance);
  const budget = checkNumber(budgetPounds, "budgetPounds", "budget_pounds");
  if (budget === undefined) throw new InputError("budget_pounds is required, for example 1 for £1.");
  const price = electricityPrice({ date, pricePerKwh });
  const kwhAffordable = (budget * 100) / price.unitPence;

  if (a.kind === "cycle") {
    const count = kwhAffordable / a.kwhPerUse;
    return {
      appliance: a.name,
      budget: formatMoney(budget * 100),
      uses: round(count, 1),
      useLabel: a.useLabel,
      summary: `${formatMoney(budget * 100)} pays for about ${round(count, 1)} ${a.useLabel}${round(count, 1) === 1 ? "" : "s"} of ${withArticle(a.name)}.`,
      price: priceInfo(price),
    };
  }

  const power = checkNumber(watts, "watts") ?? a.watts;
  const hours = kwhAffordable / (power / 1000);
  return {
    appliance: a.name,
    budget: formatMoney(budget * 100),
    watts: power,
    minutes: round(hours * 60, 1),
    duration: formatMinutes(hours * 60),
    summary: `${formatMoney(budget * 100)} runs ${withArticle(a.name)} (${power} W) for about ${formatMinutes(hours * 60)}.`,
    price: priceInfo(price),
  };
}

// ---------- Tool 4: household_breakdown ----------
export function householdBreakdown({ items, pricePerKwh, date } = {}) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    throw new InputError("Give between 1 and 30 appliances, each with how often you use it.");
  }
  const price = electricityPrice({ date, pricePerKwh });

  const rows = items.map((item) => {
    const spec = typeof item === "string" ? { appliance: item } : item ?? {};
    const tpw = checkNumber(spec.timesPerWeek ?? 7, "timesPerWeek", "times_per_week");
    const r = runningCost({ appliance: spec.appliance, minutes: spec.minutes, uses: spec.uses, watts: spec.watts, pricePerKwh: price.unitPence });
    return { appliance: r.appliance, perUse: r.cost, perUsePence: r.costPence, timesPerWeek: tpw, perYearPence: r.costPence * tpw * 52, kwhPerYear: r.kwh * tpw * 52 };
  });

  const totalPence = rows.reduce((sum, r) => sum + r.perYearPence, 0);
  const ranked = rows
    .sort((x, y) => y.perYearPence - x.perYearPence)
    .map((r) => ({
      ...r,
      perYearPence: round(r.perYearPence, 2),
      perYear: formatMoney(r.perYearPence),
      kwhPerYear: round(r.kwhPerYear, 1),
      sharePercent: totalPence > 0 ? round((r.perYearPence / totalPence) * 100, 1) : 0,
    }));

  return {
    items: ranked,
    total: {
      perYearPence: round(totalPence, 2),
      perYear: formatMoney(totalPence),
      perMonth: formatMoney(totalPence / 12),
      kwhPerYear: round(ranked.reduce((s, r) => s + r.kwhPerYear, 0), 1),
    },
    biggest: ranked[0].appliance,
    note: "Running costs only. Your bill also includes a daily standing charge, paid whatever you use.",
    price: priceInfo(price),
  };
}

// ---------- Tool 5: list_appliances ----------
export function listAppliances({ category } = {}) {
  if (category !== undefined && !Object.hasOwn(CATEGORIES, category)) {
    throw new InputError(`Unknown category "${category}". Use one of: ${Object.keys(CATEGORIES).join(", ")}.`);
  }
  return {
    categories: CATEGORIES,
    appliances: APPLIANCES.filter((a) => !category || a.category === category).map((a) => ({
      id: a.id,
      name: a.name,
      category: CATEGORIES[a.category],
      typical:
        a.kind === "power"
          ? `${a.watts} W, about ${formatMinutes(a.typicalMinutes)} per ${a.useLabel}`
          : `${a.kwhPerUse} kWh per ${a.useLabel}`,
    })),
  };
}

// ---------- Tool 6: appliance_info ----------
export function applianceInfo({ appliance, pricePerKwh, date } = {}) {
  const a = resolveAppliance(appliance);
  const typical = runningCost({ appliance: a.id, pricePerKwh, date });
  return {
    id: a.id,
    name: a.name,
    category: CATEGORIES[a.category],
    kind: a.kind,
    ...(a.kind === "power"
      ? { typicalWatts: a.watts, typicalMinutesPerUse: a.typicalMinutes }
      : { typicalKwhPerUse: a.kwhPerUse }),
    useLabel: a.useLabel,
    typicalCostPerUse: typical.cost,
    note: a.note,
    tip: a.tip,
    price: typical.price,
  };
}

// ---------- Tool 7: energy_price ----------
export function energyPrice({ date } = {}) {
  const price = electricityPrice({ date });
  const next = nextPriceChange(date ?? new Date());
  return {
    pencePerKwh: price.unitPence,
    standingChargePencePerDay: price.standingPence,
    period: price.period,
    basis: price.label,
    source: price.source,
    ...(next ? { nextChange: { from: next.from, pencePerKwh: next.unitPence } } : {}),
    ...(price.outOfDate ? { warning: "These figures may be out of date; check Ofgem for the latest price cap." } : {}),
    note: "This is the GB average for Direct Debit customers on a standard variable tariff. Fixed tariffs and regions differ: use the unit rate from your own bill for exact costs. The standing charge is paid daily whatever you use, so it isn't included in appliance running costs.",
  };
}
