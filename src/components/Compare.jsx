import { useState } from "react";
import { findAppliance } from "../core/appliances.js";
import { compareCosts } from "../core/calc.js";
import ApplianceSelect, { NumberField, toNumber } from "./ApplianceSelect.jsx";

const START = [
  { appliance: "air-fryer", amount: "20" },
  { appliance: "oven", amount: "30" },
];

export default function Compare({ pricePerKwh }) {
  const [rows, setRows] = useState(START);
  const [timesPerWeek, setTimesPerWeek] = useState("3");

  const update = (i, patch) => setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));

  let result;
  let error;
  try {
    result = compareCosts({
      appliances: rows.map((r) => {
        const a = findAppliance(r.appliance);
        return a.kind === "cycle"
          ? { appliance: r.appliance, uses: toNumber(r.amount) }
          : { appliance: r.appliance, minutes: toNumber(r.amount) };
      }),
      timesPerWeek: toNumber(timesPerWeek),
      pricePerKwh,
    });
  } catch (e) {
    error = e.message;
  }
  const max = result ? Math.max(...result.ranked.map((r) => r.costPence)) : 1;

  return (
    <div className="calc">
      <div className="calc-inputs">
        {rows.map((row, i) => {
          const a = findAppliance(row.appliance);
          const isCycle = a.kind === "cycle";
          return (
            <div key={i} className="compare-row">
              <ApplianceSelect
                id={`cmp-${i}`}
                label={`Option ${i + 1}`}
                value={row.appliance}
                onChange={(id) => update(i, { appliance: id, amount: "" })}
              />
              <NumberField
                id={`cmp-amount-${i}`}
                label={isCycle ? `${a.useLabel}s` : "Minutes"}
                value={row.amount}
                onChange={(v) => update(i, { amount: v })}
                placeholder={isCycle ? "1" : String(a.typicalMinutes)}
              />
              {rows.length > 2 && (
                <button type="button" className="icon-btn" aria-label={`Remove option ${i + 1}`} onClick={() => setRows((r) => r.filter((_, j) => j !== i))}>
                  ✕
                </button>
              )}
            </div>
          );
        })}
        <div className="row-actions">
          {rows.length < 4 && (
            <button type="button" className="btn" onClick={() => setRows((r) => [...r, { appliance: "microwave", amount: "" }])}>
              + Add another
            </button>
          )}
        </div>
        <NumberField id="cmp-times" label="Times a week" value={timesPerWeek} onChange={setTimesPerWeek} placeholder="3" step="1" />
      </div>

      <div className="calc-result" aria-live="polite">
        {error ? (
          <p className="error">{error}</p>
        ) : (
          <>
            <p className="result-label">Cheapest</p>
            <p className="big-number">{result.cheapest}</p>
            <p className="result-sub">
              Saves {result.saving.perUse} each time vs {result.saving.versus.toLowerCase()}
              {result.saving.perYear && <> · {result.saving.perYear} a year</>}
            </p>
            <ol className="bars">
              {result.ranked.map((r, i) => (
                <li key={`${r.appliance}-${i}`}>
                  <div className="bar-head">
                    <span>{r.appliance}</span>
                    <strong>{r.cost}</strong>
                  </div>
                  <div className="bar">
                    <span style={{ width: `${Math.max(4, (r.costPence / max) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
