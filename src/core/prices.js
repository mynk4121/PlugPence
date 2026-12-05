// Ofgem energy price cap: GB average electricity rates for Direct Debit customers
// on a standard variable (default) tariff. Updated every quarter.
// Source: https://www.ofgem.gov.uk/information-consumers/energy-advice-households/energy-price-cap
export const PRICE_CAP_PERIODS = [
  { from: "2026-10-01", to: "2026-12-31", unitPence: 26.32, standingPence: 54.83 },
  { from: "2027-01-01", to: "2027-03-31", unitPence: 32.69, standingPence: 54.77 },
];

export const PRICE_SOURCE = {
  name: "Ofgem energy price cap (GB average, Direct Debit)",
  url: "https://www.ofgem.gov.uk/information-consumers/energy-advice-households/energy-price-cap",
};

export const MIN_PRICE_PENCE = 1;
export const MAX_PRICE_PENCE = 200;

const isoDate = (date) => {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) throw new RangeError("Invalid date");
  return d.toISOString().slice(0, 10);
};

/**
 * The electricity price to use for calculations.
 * A custom price (pence per kWh) wins; otherwise the price cap period covering `date`.
 * Outside the known periods, the nearest period is used and `outOfDate` is set.
 */
export function electricityPrice({ date = new Date(), pricePerKwh } = {}) {
  if (pricePerKwh !== undefined && pricePerKwh !== null) {
    const p = Number(pricePerKwh);
    if (!Number.isFinite(p) || p < MIN_PRICE_PENCE || p > MAX_PRICE_PENCE) {
      throw new RangeError(`Price per kWh must be between ${MIN_PRICE_PENCE}p and ${MAX_PRICE_PENCE}p.`);
    }
    return { unitPence: p, custom: true, label: `your price (${round(p, 2)}p per kWh)` };
  }

  const day = isoDate(date);
  const period =
    PRICE_CAP_PERIODS.find((p) => day >= p.from && day <= p.to) ??
    (day < PRICE_CAP_PERIODS[0].from ? PRICE_CAP_PERIODS[0] : PRICE_CAP_PERIODS.at(-1));
  const outOfDate = !(day >= period.from && day <= period.to);

  return {
    unitPence: period.unitPence,
    standingPence: period.standingPence,
    custom: false,
    period: { from: period.from, to: period.to },
    outOfDate,
    label: `the UK price cap (${period.unitPence}p per kWh, ${formatPeriod(period)})`,
    source: PRICE_SOURCE,
  };
}

/** The next known period after `date`, if any (for "prices change on…" notes). */
export function nextPriceChange(date = new Date()) {
  const day = isoDate(date);
  return PRICE_CAP_PERIODS.find((p) => p.from > day) ?? null;
}

export function formatPeriod({ from, to }) {
  const fmt = (s) =>
    new Date(`${s}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return `${fmt(from)} – ${fmt(to)}`;
}

export const round = (n, dp = 2) => Math.round(n * 10 ** dp) / 10 ** dp;
