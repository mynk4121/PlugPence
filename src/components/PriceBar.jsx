import { electricityPrice, formatPeriod, nextPriceChange } from "../core/prices.js";

export default function PriceBar({ customPrice, onCustomPrice }) {
  const cap = electricityPrice();
  const next = nextPriceChange();
  const usingCustom = customPrice !== "";

  return (
    <section className="price-bar" aria-label="Electricity price">
      <div className="price-main">
        <span className="price-icon" aria-hidden="true">
          ⚡
        </span>
        <div>
          <p className="price-title">
            {usingCustom ? (
              <>
                Using <strong>your price: {customPrice}p per kWh</strong>
              </>
            ) : (
              <>
                Using the <strong>UK price cap: {cap.unitPence}p per kWh</strong> ({formatPeriod(cap.period)})
              </>
            )}
          </p>
          <p className="price-sub">
            {usingCustom
              ? "Clear the box to go back to the UK average."
              : next
                ? `Changes to ${next.unitPence}p on ${formatPeriod({ from: next.from, to: next.from }).split(" – ")[0]}. For exact costs, enter the unit rate from your bill.`
                : "For exact costs, enter the unit rate from your bill."}
            {cap.outOfDate && !usingCustom && " These built-in figures may be out of date."}
          </p>
        </div>
      </div>
      <label className="price-own" htmlFor="own-price">
        <span>My price</span>
        <span className="input-wrap has-suffix">
          <input
            id="own-price"
            type="number"
            inputMode="decimal"
            min="1"
            max="200"
            step="0.01"
            placeholder={String(cap.unitPence)}
            value={customPrice}
            onChange={(e) => onCustomPrice(e.target.value)}
          />
          <span className="suffix">p/kWh</span>
        </span>
      </label>
    </section>
  );
}
