// Protocol tests: a simulated MCP client talking to the HTTP handler, per the MCP 2025-11-25 spec.
import assert from "node:assert/strict";
import { test } from "node:test";
import mcpFunction from "../netlify/functions/mcp.mjs";
import { handleHttp, LATEST_VERSION } from "../netlify/lib/mcp.mjs";

const URL_ = "https://plugpence.example/mcp";
const SITE = "https://plugpence.example";
let nextId = 1;

function post(body, headers = {}) {
  return new Request(URL_, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function rpc(method, params, headers) {
  const res = await handleHttp(post({ jsonrpc: "2.0", id: nextId++, method, params }, headers), { siteUrl: SITE });
  return { res, body: await res.json() };
}

const call = (name, args) => rpc("tools/call", { name, arguments: args }, { "MCP-Protocol-Version": LATEST_VERSION });

test("initialize negotiates the protocol version", async () => {
  const { res, body } = await rpc("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "test-client", version: "1.0" },
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /application\/json/);
  assert.equal(body.result.protocolVersion, "2025-06-18");
  assert.deepEqual(body.result.capabilities, { tools: { listChanged: false } });
  assert.equal(body.result.serverInfo.name, "plugpence");
  assert.match(body.result.instructions, /running_cost/);

  const unknown = await rpc("initialize", { protocolVersion: "1999-01-01", capabilities: {}, clientInfo: { name: "x", version: "1" } });
  assert.equal(unknown.body.result.protocolVersion, LATEST_VERSION);
});

test("notifications and client responses get 202 with no body", async () => {
  const res = await handleHttp(post({ jsonrpc: "2.0", method: "notifications/initialized" }));
  assert.equal(res.status, 202);
  assert.equal(await res.text(), "");
  const resp = await handleHttp(post({ jsonrpc: "2.0", id: 5, result: {} }));
  assert.equal(resp.status, 202);
});

test("ping", async () => {
  const { body } = await rpc("ping");
  assert.deepEqual(body.result, {});
});

test("tools/list returns 7 read-only tools with object schemas", async () => {
  const { body } = await rpc("tools/list", {});
  const names = body.result.tools.map((t) => t.name);
  assert.deepEqual(names, [
    "running_cost",
    "compare_costs",
    "time_for_budget",
    "household_breakdown",
    "list_appliances",
    "appliance_info",
    "energy_price",
  ]);
  for (const t of body.result.tools) {
    assert.equal(t.inputSchema.type, "object");
    assert.ok(t.description.length > 20);
    assert.equal(t.annotations.readOnlyHint, true);
    assert.equal(t.annotations.destructiveHint, false);
  }
});

test("running_cost returns text and structured content", async () => {
  const { body } = await call("running_cost", { appliance: "kettle", date: "2026-12-06", times_per_week: 35 });
  const r = body.result;
  assert.equal(r.isError, false);
  assert.equal(r.content[0].type, "text");
  assert.match(r.content[0].text, /Kettle for 3 minutes: 3\.9p/);
  assert.match(r.content[0].text, /a year/);
  assert.equal(r.structuredContent.costPence, 3.95);
  assert.equal(r.structuredContent.totals.timesPerWeek, 35);
});

test("compare_costs accepts names and per-item objects", async () => {
  const { body } = await call("compare_costs", {
    appliances: [{ appliance: "oven", minutes: 30 }, { appliance: "air fryer", minutes: 18 }],
    times_per_week: 4,
    date: "2026-12-06",
  });
  assert.equal(body.result.isError, false);
  assert.equal(body.result.structuredContent.cheapest, "Air fryer");
  assert.match(body.result.content[0].text, /1\. Air fryer: .* - cheapest/);
  assert.match(body.result.content[0].text, /a year/);
});

test("time_for_budget, household_breakdown, list_appliances, appliance_info, energy_price", async () => {
  const budget = await call("time_for_budget", { appliance: "electric heater", budget_pounds: 1, date: "2026-12-06" });
  assert.match(budget.body.result.content[0].text, /£1\.00 runs an electric fan heater/);

  const home = await call("household_breakdown", {
    items: [
      { appliance: "tumble dryer", times_per_week: 3 },
      { appliance: "kettle", uses: 1, times_per_week: 35 },
    ],
    price_per_kwh: 30,
  });
  assert.equal(home.body.result.structuredContent.biggest, "Tumble dryer");
  assert.match(home.body.result.content[0].text, /^Total: £/);
  assert.match(home.body.result.content[0].text, /your price \(30p per kWh\)/);

  const list = await call("list_appliances", { category: "laundry" });
  assert.match(list.body.result.content[0].text, /Tumble dryer \(Laundry\)/);

  const info = await call("appliance_info", { appliance: "dishwasher" });
  assert.match(info.body.result.content[0].text, /Tip: /);

  const price = await call("energy_price", { date: "2026-12-06" });
  assert.match(price.body.result.content[0].text, /26\.32p per kWh/);
  assert.match(price.body.result.content[0].text, /From 2027-01-01 it changes to 32\.69p/);
});

test("bad tool input comes back as isError so the model can retry", async () => {
  const { body } = await call("running_cost", { appliance: "flux capacitor" });
  assert.equal(body.result.isError, true);
  assert.match(body.result.content[0].text, /don't know an appliance/);

  const neg = await call("running_cost", { appliance: "kettle", minutes: -3 });
  assert.equal(neg.body.result.isError, true);

  const price = await call("running_cost", { appliance: "kettle", price_per_kwh: 900 });
  assert.equal(price.body.result.isError, true);
  assert.match(price.body.result.content[0].text, /between 1p and 200p/);
});

test("unknown tool and unknown method are JSON-RPC errors", async () => {
  const tool = await call("make_tea", {});
  assert.equal(tool.body.error.code, -32602);
  const method = await rpc("resources/list", {});
  assert.equal(method.body.error.code, -32601);
});

test("HTTP rules: GET 405, OPTIONS preflight, parse errors, batches, bad versions", async () => {
  const get = await handleHttp(new Request(URL_, { method: "GET", headers: { Accept: "text/event-stream" } }));
  assert.equal(get.status, 405);
  assert.match(get.headers.get("allow"), /POST/);

  const pre = await handleHttp(new Request(URL_, { method: "OPTIONS", headers: { Origin: "http://localhost:6274" } }));
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("access-control-allow-origin"), "http://localhost:6274");
  assert.match(pre.headers.get("access-control-allow-headers"), /MCP-Protocol-Version/);

  const bad = await handleHttp(post("{not json"));
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).error.code, -32700);

  const batch = await handleHttp(post([{ jsonrpc: "2.0", id: 1, method: "ping" }]));
  assert.equal(batch.status, 400);

  const version = await handleHttp(post({ jsonrpc: "2.0", id: 1, method: "ping" }, { "MCP-Protocol-Version": "2099-01-01" }));
  assert.equal(version.status, 400);

  const invalid = await handleHttp(post({ id: 1, method: "ping" }));
  assert.equal(invalid.status, 400);
});

test("Origin validation: unknown origins get 403, known ones pass with CORS", async () => {
  const evil = await handleHttp(post({ jsonrpc: "2.0", id: 1, method: "ping" }, { Origin: "https://evil.example" }), { siteUrl: SITE });
  assert.equal(evil.status, 403);

  const own = await handleHttp(post({ jsonrpc: "2.0", id: 1, method: "ping" }, { Origin: SITE }), { siteUrl: SITE });
  assert.equal(own.status, 200);
  assert.equal(own.headers.get("access-control-allow-origin"), SITE);

  const claude = await handleHttp(post({ jsonrpc: "2.0", id: 1, method: "ping" }, { Origin: "https://claude.ai" }));
  assert.equal(claude.status, 200);

  const extra = await handleHttp(post({ jsonrpc: "2.0", id: 1, method: "ping" }, { Origin: "https://friend.example" }), {
    extraOrigins: ["https://friend.example"],
  });
  assert.equal(extra.status, 200);
});

test("the Netlify function wires up the handler at /mcp", async () => {
  const res = await mcpFunction(post({ jsonrpc: "2.0", id: 99, method: "tools/list" }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).result.tools.length, 7);
});
