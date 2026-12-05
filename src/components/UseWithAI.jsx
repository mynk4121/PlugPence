import { useState } from "react";

const TOOLS = [
  ["running_cost", "Cost of running one appliance, per use and per year"],
  ["compare_costs", "Compare 2–4 appliances, e.g. air fryer vs oven"],
  ["time_for_budget", "How long £1 (or any amount) runs an appliance"],
  ["household_breakdown", "Yearly cost of all your appliances, biggest first"],
  ["list_appliances", "Every appliance PlugPence knows"],
  ["appliance_info", "Typical power, cost and a money-saving tip"],
  ["energy_price", "The electricity price being used, and when it changes"],
];

const EXAMPLES = [
  "Is it cheaper to cook chips in my air fryer or the oven?",
  "How much does my tumble dryer cost a year if I use it 4 times a week?",
  "How long can I run my oil heater for £1?",
  "I pay 24.5p per kWh. What does a 10-minute electric shower cost?",
];

function CopyBlock({ label, text }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="copy-block">
      <div className="copy-head">
        <span>{label}</span>
        <button
          type="button"
          className="btn btn--small"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              /* clipboard blocked: the text is visible to copy by hand */
            }
          }}
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <pre>
        <code>{text}</code>
      </pre>
    </div>
  );
}

export default function UseWithAI() {
  const origin = typeof window === "undefined" ? "https://plugpence.netlify.app" : window.location.origin;
  const endpoint = `${origin}/mcp`;

  return (
    <section id="ai" className="section" aria-labelledby="ai-title">
      <h2 id="ai-title">Use PlugPence with AI</h2>
      <p className="lead">
        PlugPence is also an <strong>MCP server</strong>: AI assistants like Claude and Cursor can call its calculators
        directly, so they give exact costs instead of guessing. No sign-up and no keys needed.
      </p>

      <div className="ai-grid">
        <div className="card">
          <h3>Connect it</h3>
          <CopyBlock label="Server URL" text={endpoint} />
          <CopyBlock label="Claude Code" text={`claude mcp add --transport http plugpence ${endpoint}`} />
          <CopyBlock
            label="Cursor (.cursor/mcp.json)"
            text={JSON.stringify({ mcpServers: { plugpence: { url: endpoint } } }, null, 2)}
          />
          <p className="small muted">
            In other apps that support remote MCP servers (for example as a custom connector), add the server URL above.
          </p>
        </div>

        <div className="card">
          <h3>Then just ask</h3>
          <ul className="examples">
            {EXAMPLES.map((q) => (
              <li key={q}>“{q}”</li>
            ))}
          </ul>
          <h3>Tools it provides</h3>
          <ul className="tool-list">
            {TOOLS.map(([name, what]) => (
              <li key={name}>
                <code>{name}</code> {what}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
