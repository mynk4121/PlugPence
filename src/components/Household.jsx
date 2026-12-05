import { useState } from "react";
import { findAppliance } from "../core/appliances.js";
import { householdBreakdown } from "../core/calc.js";
import ApplianceSelect, { NumberField, toNumber } from "./ApplianceSelect.jsx";

const START = [
  { appliance: "kettle", perWeek: "35", minutes: "" },
  { appliance: "tumble-dryer", perWeek: "3", minutes: "" },
  { appliance: "washing-machine", perWeek: "4", minutes: "" },
  { appliance: "tv", perWeek: "7", minutes: "" },
  { appliance: "fridge-freezer", perWeek: "7", minutes: "" },
];

export default function Household({ pricePerKwh }) {
  const [rows, setRows] = useState(START);
  const update = (i, patch) => setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));

  let result;
  let error;
  try {
    result = householdBreakdown({
      items: rows.map((r) => ({
        appliance: r.appliance,
        timesPerWeek: toNumber(r.perWeek) ?? 0,
        minutes: findAppliance(r.appliance).kind === "power" ? toNumber(r.minutes) : undefined,
      })),
      pricePerKwh,
    });
  } catch (e) {
    error = e.message;
  }
  const max = result ? Math.max(...result.items.map((r) => r.perYearPence), 1) : 1;

  return (
    <div className="calc">
      <div className="calc-inputs">
        {rows.map((row, i) => {
          const a = findAppliance(row.appliance);
          return (
            <div key={i} className="home-row">
              <ApplianceSelect id={`home-${i}`} label={i === 0 ? "Appliance" : ""} value={row.appliance} onChange={(id) => update(i, { appliance: id, minutes: "" })} />
              <NumberField id={`home-week-${i}`} label={i === 0 ? "Per week" : ""} value={row.perWeek} onChange={(v) => update(i, { perWeek: v })} placeholder="7" step="1" />
              {a.kind === "power" ? (
                <NumberField id={`home-min-${i}`} label={i === 0 ? "Minutes" : ""} value={row.minutes} onChange={(v) => update(i, { minutes: v })} placeholder={String(a.typicalMinutes)} />
              ) : (
                <span className="field per-label">per {a.useLabel}</span>
              )}
              <button type="button" className="icon-btn" aria-label={`Remove ${a.name}`} onClick={() => setRows((r) => r.filter((_, j) => j !== i))} disabled={rows.length === 1}>
                ✕
              </button>
            </div>
          );
        })}
        <div className="row-actions">
          {rows.length < 30 && (
            <button type="button" className="btn" onClick={() => setRows((r) => [...r, { appliance: "microwave", perWeek: "7", minutes: "" }])}>
              + Add appliance
            </button>
          )}
        </div>
      </div>

      <div className="calc-result" aria-live="polite">
        {error ? (
          <p className="error">{error}</p>
        ) : (
          <>
            <p className="result-label">These appliances cost about</p>
            <p className="big-number">
              {result.total.perYear}
              <span className="per"> a year</span>
            </p>
            <p className="result-sub">
              about {result.total.perMonth} a month · {result.total.kwhPerYear.toLocaleString("en-GB")} kWh
            </p>
            <ol className="bars">
              {result.items.map((r, i) => (
                <li key={`${r.appliance}-${i}`}>
                  <div className="bar-head">
                    <span>{r.appliance}</span>
                    <strong>
                      {r.perYear} <span className="muted">({r.sharePercent}%)</span>
                    </strong>
                  </div>
                  <div className="bar">
                    <span style={{ width: `${Math.max(2, (r.perYearPence / max) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ol>
            <p className="small muted">{result.note}</p>
          </>
        )}
      </div>
    </div>
  );
}
