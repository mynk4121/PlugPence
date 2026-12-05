import { APPLIANCES, CATEGORIES } from "../core/appliances.js";

/** A <select> of all appliances, grouped by category. */
export default function ApplianceSelect({ value, onChange, id, label = "Appliance" }) {
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {Object.entries(CATEGORIES).map(([key, name]) => (
          <optgroup key={key} label={name}>
            {APPLIANCES.filter((a) => a.category === key).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

/** Number input that keeps the raw text so people can type freely. Empty = use the typical value. */
export function NumberField({ id, label, value, onChange, placeholder, suffix, min = 0, step = "any", hint }) {
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className={`input-wrap${suffix ? " has-suffix" : ""}`}>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
        {suffix && <span className="suffix">{suffix}</span>}
      </span>
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

/** "" → undefined, otherwise a number (NaN stays NaN so validation can report it). */
export const toNumber = (text) => (text === "" || text === undefined ? undefined : Number(text));
