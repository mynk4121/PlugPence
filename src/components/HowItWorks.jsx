import { electricityPrice, formatPeriod, PRICE_SOURCE } from "../core/prices.js";

export default function HowItWorks() {
  const cap = electricityPrice();
  return (
    <section id="how" className="section" aria-labelledby="how-title">
      <h2 id="how-title">How it works</h2>
      <div className="how-grid">
        <div className="card">
          <h3>The maths</h3>
          <p className="formula">
            <strong>Cost</strong> = power (kW) × hours × price per kWh
          </p>
          <p>
            A 3,000 W kettle running for 3 minutes uses 3 × 0.05 = 0.15 kWh. At {cap.unitPence}p per kWh that's about{" "}
            {Math.round(0.15 * cap.unitPence * 10) / 10}p. Washing machines, dishwashers and dryers are worked out per
            load instead.
          </p>
        </div>
        <div className="card">
          <h3>The price</h3>
          <p>
            By default PlugPence uses the{" "}
            <a href={PRICE_SOURCE.url} target="_blank" rel="noopener noreferrer">
              Ofgem energy price cap
            </a>{" "}
            for {formatPeriod(cap.period)}: {cap.unitPence}p per kWh, the GB average for Direct Debit customers. Fixed
            tariffs and regions differ, so enter the unit rate from your bill for exact costs.
          </p>
          <p className="small muted">
            Your bill also has a daily standing charge, paid whatever you use, so it isn't part of an appliance's cost.
          </p>
        </div>
        <div className="card">
          <h3>Typical, not exact</h3>
          <p>
            Each appliance uses a typical power and running time. Yours may differ: check the watts on its label (or in
            the manual) and type them in for a more accurate answer.
          </p>
          <p className="small muted">Nothing you enter is stored or sent anywhere. Everything is calculated on this page.</p>
        </div>
      </div>
    </section>
  );
}
