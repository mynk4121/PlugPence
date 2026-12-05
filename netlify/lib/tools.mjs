// MCP tool definitions for PlugPence: schemas the AI sees, and handlers that call the shared maths.
import {
  applianceInfo,
  compareCosts,
  energyPrice,
  householdBreakdown,
  InputError,
  listAppliances,
  runningCost,
  timeForBudget,
} from "../../src/core/calc.js";
import { CATEGORIES } from "../../src/core/appliances.js";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const P = {
  appliance: {
    type: "string",
    description: "Appliance name in plain words, e.g. 'kettle', 'tumble dryer', 'air fryer', 'electric heater'. Call list_appliances to see all.",
  },
  minutes: { type: "number", exclusiveMinimum: 0, description: "How long it runs, in minutes. Leave out to use a typical time." },
  uses: { type: "number", exclusiveMinimum: 0, description: "Number of uses/loads/cycles (e.g. 2 dryer loads). Leave out for one use." },
  watts: { type: "number", exclusiveMinimum: 0, description: "The appliance's power in watts from its label, if known. Overrides the typical value." },
  times_per_week: { type: "number", minimum: 0, description: "How many times a week it's used, to also get weekly, monthly and yearly costs." },
  price_per_kwh: {
    type: "number",
    exclusiveMinimum: 0,
    description: "Electricity unit rate in pence per kWh from the user's bill. Leave out to use the current UK price cap.",
  },
  date: {
    type: "string",
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
    description: "Date (YYYY-MM-DD) whose price cap to use, e.g. for next quarter. Leave out for today.",
  },
};

const itemSchema = {
  type: "object",
  properties: { appliance: P.appliance, minutes: P.minutes, uses: P.uses, watts: P.watts },
  required: ["appliance"],
  additionalProperties: false,
};

function pick(args, map) {
  const out = {};
  for (const [from, to] of Object.entries(map)) {
    if (args[from] !== undefined) out[to] = args[from];
  }
  return out;
}

const common = { price_per_kwh: "pricePerKwh", date: "date" };
const priceLine = (price) => `Price used: ${price.basis}.${price.warning ? ` ${price.warning}` : ""}`;
const assumptionsLine = (list) => (list?.length ? `Assumptions: ${list.join(" ")}` : "");

export const TOOLS = [
  {
    name: "running_cost",
    title: "Running cost of an appliance",
    description:
      "Exact electricity cost of running one household appliance in the UK, for a time or number of uses. Optionally gives weekly, monthly and yearly totals. Use this instead of estimating.",
    inputSchema: {
      type: "object",
      properties: { appliance: P.appliance, minutes: P.minutes, uses: P.uses, watts: P.watts, times_per_week: P.times_per_week, price_per_kwh: P.price_per_kwh, date: P.date },
      required: ["appliance"],
      additionalProperties: false,
    },
    run(args) {
      const r = runningCost({ ...pick(args, { appliance: "appliance", minutes: "minutes", uses: "uses", watts: "watts", times_per_week: "timesPerWeek", ...common }) });
      const what = r.kind === "cycle" ? `${r.uses} ${r.uses === 1 ? "use" : "uses"}` : `${r.minutes} minutes`;
      const lines = [`${r.appliance} for ${what}: ${r.cost} (${r.kwh} kWh).`];
      if (r.totals) {
        lines.push(
          `At ${r.totals.timesPerWeek} times a week: ${formatPence(r.totals.perWeekPence)} a week, ${formatPence(r.totals.perMonthPence)} a month, ${formatPence(r.totals.perYearPence)} a year.`,
        );
      }
      lines.push(priceLine(r.price), assumptionsLine(r.assumptions), `Tip: ${r.tip}`);
      return { text: lines.filter(Boolean).join("\n"), data: r };
    },
  },
  {
    name: "compare_costs",
    title: "Compare appliance running costs",
    description:
      "Compare the running cost of 2–4 appliances doing the same job (e.g. air fryer vs oven, tumble dryer vs heated airer), ranked cheapest first, with the saving per use and per year.",
    inputSchema: {
      type: "object",
      properties: {
        appliances: {
          type: "array",
          minItems: 2,
          maxItems: 4,
          description: "Appliance names, or objects with their own minutes/uses/watts when they take different times.",
          items: { anyOf: [{ type: "string" }, itemSchema] },
        },
        minutes: P.minutes,
        uses: P.uses,
        times_per_week: P.times_per_week,
        price_per_kwh: P.price_per_kwh,
        date: P.date,
      },
      required: ["appliances"],
      additionalProperties: false,
    },
    run(args) {
      const r = compareCosts({ ...pick(args, { appliances: "appliances", minutes: "minutes", uses: "uses", times_per_week: "timesPerWeek", ...common }) });
      const lines = r.ranked.map((x, i) => `${i + 1}. ${x.appliance}: ${x.cost} (${x.kwh} kWh)${i === 0 ? " - cheapest" : ""}`);
      lines.push(`Saving vs ${r.saving.versus}: ${r.saving.perUse} per use${r.saving.perYear ? `, ${r.saving.perYear} a year` : ""}.`);
      lines.push(priceLine(r.price));
      return { text: lines.join("\n"), data: r };
    },
  },
  {
    name: "time_for_budget",
    title: "How long a budget runs an appliance",
    description: "How long a given amount of money (e.g. £1) runs an appliance, or how many loads/cycles it pays for.",
    inputSchema: {
      type: "object",
      properties: {
        appliance: P.appliance,
        budget_pounds: { type: "number", exclusiveMinimum: 0, description: "Amount in pounds, e.g. 1 for £1, 0.5 for 50p." },
        watts: P.watts,
        price_per_kwh: P.price_per_kwh,
        date: P.date,
      },
      required: ["appliance", "budget_pounds"],
      additionalProperties: false,
    },
    run(args) {
      const r = timeForBudget({ ...pick(args, { appliance: "appliance", budget_pounds: "budgetPounds", watts: "watts", ...common }) });
      return { text: `${r.summary}\n${priceLine(r.price)}`, data: r };
    },
  },
  {
    name: "household_breakdown",
    title: "Yearly cost of several appliances",
    description:
      "Yearly electricity cost of several appliances based on how often each is used, ranked from most to least expensive with each one's share. Running costs only (no standing charge).",
    inputSchema: {
      type: "object",
      properties: {
        items: {
          type: "array",
          minItems: 1,
          maxItems: 30,
          items: {
            ...itemSchema,
            properties: { ...itemSchema.properties, times_per_week: { ...P.times_per_week, description: "Uses per week (default 7, i.e. daily)." } },
          },
        },
        price_per_kwh: P.price_per_kwh,
        date: P.date,
      },
      required: ["items"],
      additionalProperties: false,
    },
    run(args) {
      const items = Array.isArray(args.items)
        ? args.items.map((i) => (typeof i === "object" && i ? { ...pick(i, { appliance: "appliance", minutes: "minutes", uses: "uses", watts: "watts", times_per_week: "timesPerWeek" }) } : i))
        : args.items;
      const r = householdBreakdown({ items, ...pick(args, common) });
      const lines = r.items.map((x) => `- ${x.appliance}: ${x.perYear} a year (${x.sharePercent}%), ${x.perUse} per use × ${x.timesPerWeek} a week`);
      lines.unshift(`Total: ${r.total.perYear} a year (about ${r.total.perMonth} a month, ${r.total.kwhPerYear} kWh). Biggest cost: ${r.biggest}.`);
      lines.push(r.note, priceLine(r.price));
      return { text: lines.join("\n"), data: r };
    },
  },
  {
    name: "list_appliances",
    title: "List known appliances",
    description: "List the appliances PlugPence knows, with their typical power, optionally filtered by category.",
    inputSchema: {
      type: "object",
      properties: { category: { type: "string", enum: Object.keys(CATEGORIES), description: "Optional category filter." } },
      additionalProperties: false,
    },
    run(args) {
      const r = listAppliances(pick(args, { category: "category" }));
      return { text: r.appliances.map((a) => `- ${a.name} (${a.category}): ${a.typical}`).join("\n"), data: r };
    },
  },
  {
    name: "appliance_info",
    title: "About an appliance",
    description: "Typical power, typical use time, cost per typical use and a money-saving tip for one appliance.",
    inputSchema: {
      type: "object",
      properties: { appliance: P.appliance, price_per_kwh: P.price_per_kwh, date: P.date },
      required: ["appliance"],
      additionalProperties: false,
    },
    run(args) {
      const r = applianceInfo(pick(args, { appliance: "appliance", ...common }));
      const typical =
        r.kind === "power"
          ? `Typically ${r.typicalWatts} W, used about ${r.typicalMinutesPerUse} minutes per ${r.useLabel}.`
          : `Typically ${r.typicalKwhPerUse} kWh per ${r.useLabel}.`;
      return {
        text: [`${r.name} (${r.category})`, typical, `Cost per typical ${r.useLabel}: ${r.typicalCostPerUse}.`, r.note, `Tip: ${r.tip}`, priceLine(r.price)]
          .filter(Boolean)
          .join("\n"),
        data: r,
      };
    },
  },
  {
    name: "energy_price",
    title: "Electricity price used",
    description: "The electricity unit rate PlugPence uses by default (the current UK Ofgem price cap), its dates, and the next known change.",
    inputSchema: { type: "object", properties: { date: P.date }, additionalProperties: false },
    run(args) {
      const r = energyPrice(pick(args, { date: "date" }));
      const lines = [
        `${r.pencePerKwh}p per kWh (standing charge ${r.standingChargePencePerDay}p a day), ${r.basis}.`,
        r.nextChange ? `From ${r.nextChange.from} it changes to ${r.nextChange.pencePerKwh}p per kWh.` : "",
        r.warning ?? "",
        r.note,
        `Source: ${r.source.url}`,
      ];
      return { text: lines.filter(Boolean).join("\n"), data: r };
    },
  },
];

function formatPence(p) {
  return p < 100 ? `${Math.round(p * 10) / 10}p` : `£${(p / 100).toFixed(2)}`;
}

/** Errors the caller can fix (bad input) vs. our bugs. */
export function isUserError(error) {
  return error instanceof InputError || error instanceof RangeError;
}
