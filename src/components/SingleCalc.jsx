import { useState } from "react";
import { findAppliance } from "../core/appliances.js";
import { formatMoney, runningCost, timeForBudget } from "../core/calc.js";
import ApplianceSelect, { NumberField, toNumber } from "./ApplianceSelect.jsx";

export default function SingleCalc({ pricePerKwh }) {
  const [applianceId, setApplianceId] = useState("kettle");
  const [watts, setWatts] = useState("");
  const [minutes, setMinutes] = useState("");
  const [uses, setUses] = useState("1");
  const [timesPerWeek, setTimesPerWeek] = useState("7");

  const appliance = findAppliance(applianceId);
  const isCycle = appliance.kind === "cycle";

  const choose = (id) => {
    setApplianceId(id);
    setWatts("");
    setMinutes("");
    setUses("1");
  };

  let result;
  let budget;
  let error;
  try {
    result = runningCost({
      appliance: applianceId,
      minutes: isCycle ? undefined : toNumber(minutes),
      uses: isCycle ? toNumber(uses) : undefined,
      watts: isCycle ? undefined : toNumber(watts),
      timesPerWeek: toNumber(timesPerWeek),
      pricePerKwh,
    });
    budget = timeForBudget({ appliance: applianceId, budgetPounds: 1, watts: isCycle ? undefined : toNumber(watts), pricePerKwh });
  } catch (e) {
    error = e.message;
  }

  const per = isCycle
    ? `${result?.uses ?? 1} ${appliance.useLabel}${(result?.uses ?? 1) === 1 ? "" : "s"}`
    : `${result?.minutes ?? appliance.typicalMinutes} min`;

  return (
    <div className="calc">
      <div className="calc-inputs">
        <ApplianceSelect id="single-appliance" value={applianceId} onChange={choose} label="What do you want to run?" />

        {isCycle ? (
          <NumberField
            id="single-uses"
            label={`How many ${appliance.useLabel}s?`}
            value={uses}
            onChange={setUses}
            placeholder="1"
            step="1"
            hint={`Typical: ${appliance.kwhPerUse} kWh per ${appliance.useLabel}`}
          />
        ) : (
          <div className="field-row">
            <NumberField
              id="single-minutes"
              label={`Minutes per ${appliance.useLabel}`}
              value={minutes}
              onChange={setMinutes}
              placeholder={String(appliance.typicalMinutes)}
              suffix="min"
            />
            <NumberField
              id="single-watts"
              label="Power"
              value={watts}
              onChange={setWatts}
              placeholder={String(appliance.watts)}
              suffix="W"
              hint="It's on the label"
            />
          </div>
        )}

        <NumberField
          id="single-times"
          label="Times a week"
          value={timesPerWeek}
          onChange={setTimesPerWeek}
          placeholder="7"
          step="1"
        />
      </div>

      <div className="calc-result" aria-live="polite">
        {error ? (
          <p className="error">{error}</p>
        ) : (
          <>
            <p className="result-label">
              {appliance.name} · {per}
            </p>
            <p className="big-number">{result.cost}</p>
            <p className="result-sub">
              {result.kwh} kWh per {isCycle ? "go" : appliance.useLabel}
            </p>

            {result.totals && result.totals.timesPerWeek > 0 && (
              <dl className="totals">
                <div>
                  <dt>Week</dt>
                  <dd>{formatMoney(result.totals.perWeekPence)}</dd>
                </div>
                <div>
                  <dt>Month</dt>
                  <dd>{formatMoney(result.totals.perMonthPence)}</dd>
                </div>
                <div>
                  <dt>Year</dt>
                  <dd>{formatMoney(result.totals.perYearPence)}</dd>
                </div>
              </dl>
            )}

            {budget && (
              <p className="pound-buys">
                <span aria-hidden="true">💷</span> {budget.summary}
              </p>
            )}
            <p className="tip">
              <strong>Tip:</strong> {appliance.tip}
            </p>
            {appliance.note && <p className="small muted">{appliance.note}</p>}
          </>
        )}
      </div>
    </div>
  );
}
