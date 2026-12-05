import { useState } from "react";
import Compare from "./components/Compare.jsx";
import Header from "./components/Header.jsx";
import Household from "./components/Household.jsx";
import HowItWorks from "./components/HowItWorks.jsx";
import PriceBar from "./components/PriceBar.jsx";
import SingleCalc from "./components/SingleCalc.jsx";
import UseWithAI from "./components/UseWithAI.jsx";

const TABS = [
  { id: "single", label: "One appliance", emoji: "🔌" },
  { id: "compare", label: "Compare", emoji: "⚖️" },
  { id: "home", label: "My home", emoji: "🏠" },
];

export default function App({ initialTab = "single" }) {
  const [tab, setTab] = useState(initialTab);
  const [customPrice, setCustomPrice] = useState("");

  // Only use a custom price when it's a sensible number; otherwise fall back to the price cap.
  const parsed = Number(customPrice);
  const pricePerKwh = customPrice !== "" && Number.isFinite(parsed) && parsed >= 1 && parsed <= 200 ? parsed : undefined;

  return (
    <div className="page" id="top">
      <Header />

      <section className="hero">
        <h1>
          What does it cost to <span>run?</span>
        </h1>
        <p>
          Find out what your kettle, tumble dryer, heater or TV really costs, in pence and pounds, using today's UK
          electricity prices.
        </p>
      </section>

      <PriceBar customPrice={customPrice} onCustomPrice={setCustomPrice} />

      <section id="calculators" className="card calculators" aria-label="Calculators">
        <div className="tabs" role="tablist" aria-label="Calculator">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              className={`tab ${tab === t.id ? "tab--on" : ""}`}
              onClick={() => setTab(t.id)}
            >
              <span aria-hidden="true">{t.emoji}</span> {t.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "single" && <SingleCalc pricePerKwh={pricePerKwh} />}
          {tab === "compare" && <Compare pricePerKwh={pricePerKwh} />}
          {tab === "home" && <Household pricePerKwh={pricePerKwh} />}
        </div>
      </section>

      <UseWithAI />
      <HowItWorks />

      <footer className="footer">
        <span>
          Made by{" "}
          <a href="https://github.com/mynk4121" target="_blank" rel="noopener noreferrer">
            mynk4121
          </a>
        </span>
        <span>
          <a href="https://github.com/mynk4121/PlugPence" target="_blank" rel="noopener noreferrer">
            Source code
          </a>{" "}
          · Prices: Ofgem energy price cap
        </span>
      </footer>
    </div>
  );
}
