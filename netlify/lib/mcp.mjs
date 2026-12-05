// A small, dependency-free MCP server over Streamable HTTP (stateless, JSON responses).
// Follows the MCP specification (2025-11-25) transport rules:
//  - every client message is an HTTP POST with one JSON-RPC message
//  - requests get one JSON response (Content-Type: application/json)
//  - notifications/responses get 202 Accepted with no body
//  - GET returns 405 (no server-initiated SSE stream)
//  - an Origin header, if present, must be allowed (403 otherwise)
//  - an unsupported MCP-Protocol-Version header gets 400
import { isUserError, TOOLS } from "./tools.mjs";

export const SUPPORTED_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
export const LATEST_VERSION = SUPPORTED_VERSIONS[0];
export const SERVER_INFO = { name: "plugpence", title: "PlugPence", version: "1.0.0" };
const MAX_BODY_BYTES = 100_000;

const INSTRUCTIONS =
  "PlugPence calculates exact electricity running costs for UK household appliances. " +
  "Use running_cost for one appliance, compare_costs to compare 2-4, time_for_budget for 'how long does £X last', " +
  "household_breakdown for yearly totals, and energy_price for the price used. " +
  "Costs use the current UK Ofgem price cap unless the user gives their own unit rate (price_per_kwh, pence). " +
  "If the user knows their appliance's watts, pass them for a more accurate answer.";

// JSON-RPC error codes
const PARSE_ERROR = -32700;
const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;
const INVALID_PARAMS = -32602;

const rpcError = (id, code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
const rpcResult = (id, result) => ({ jsonrpc: "2.0", id, result });

const toolList = TOOLS.map(({ name, title, description, inputSchema }) => ({
  name,
  title,
  description,
  inputSchema,
  annotations: { title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
}));
const toolsByName = new Map(TOOLS.map((t) => [t.name, t]));

/**
 * Handle one parsed JSON-RPC message.
 * Returns a JSON-RPC response object, or null for notifications and client responses.
 */
export function handleMessage(message, { log = () => {} } = {}) {
  if (!message || typeof message !== "object" || Array.isArray(message) || message.jsonrpc !== "2.0") {
    return rpcError(null, INVALID_REQUEST, "Invalid JSON-RPC 2.0 message");
  }

  const isRequest = typeof message.method === "string" && message.id !== undefined && message.id !== null;
  const isNotification = typeof message.method === "string" && (message.id === undefined || message.id === null);
  const isClientResponse = message.method === undefined && ("result" in message || "error" in message);

  if (isNotification || isClientResponse) return null; // nothing to send back (202)
  if (!isRequest) return rpcError(message.id, INVALID_REQUEST, "Invalid JSON-RPC request");

  const { id, method, params = {} } = message;

  switch (method) {
    case "initialize": {
      const requested = params?.protocolVersion;
      return rpcResult(id, {
        protocolVersion: SUPPORTED_VERSIONS.includes(requested) ? requested : LATEST_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: toolList });
    case "tools/call": {
      const tool = toolsByName.get(params?.name);
      if (!tool) return rpcError(id, INVALID_PARAMS, `Unknown tool: ${params?.name}`);
      const args = params.arguments ?? {};
      if (typeof args !== "object" || Array.isArray(args)) {
        return rpcError(id, INVALID_PARAMS, "Tool arguments must be an object");
      }
      try {
        const { text, data } = tool.run(args);
        return rpcResult(id, { content: [{ type: "text", text }], structuredContent: data, isError: false });
      } catch (error) {
        if (isUserError(error)) {
          // Tool errors go back to the model so it can fix its input and retry.
          return rpcResult(id, { content: [{ type: "text", text: `Error: ${error.message}` }], isError: true });
        }
        log({ level: "error", tool: tool.name, error: String(error?.stack ?? error) });
        return rpcResult(id, { content: [{ type: "text", text: "Error: something went wrong calculating this. Please try again." }], isError: true });
      }
    }
    default:
      return rpcError(id, METHOD_NOT_FOUND, `Method not found: ${method}`);
  }
}

/** Origins allowed to call the endpoint from a browser. Requests without an Origin (CLI/desktop clients) are fine. */
export function isAllowedOrigin(origin, { siteUrl, extra = [] } = {}) {
  if (!origin) return true;
  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return true; // local dev, MCP Inspector
  const allowed = new Set(["https://claude.ai", "https://claude.com", ...extra]);
  if (siteUrl) allowed.add(new URL(siteUrl).origin);
  return allowed.has(url.origin);
}

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

function corsHeaders(origin) {
  return origin
    ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, MCP-Protocol-Version, MCP-Session-Id, Last-Event-ID",
        "Access-Control-Max-Age": "86400",
        Vary: "Origin",
      }
    : {};
}

const json = (body, status, extraHeaders = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extraHeaders } });

/** Full HTTP handling for the MCP endpoint. Works with any Fetch-API Request (Netlify Functions, Node 18+). */
export async function handleHttp(request, { siteUrl, extraOrigins = [], log = () => {} } = {}) {
  const origin = request.headers.get("origin");
  if (!isAllowedOrigin(origin, { siteUrl, extra: extraOrigins })) {
    return json(rpcError(null, INVALID_REQUEST, "Origin not allowed"), 403);
  }
  const cors = corsHeaders(origin);

  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") {
    // No server-initiated SSE stream (GET) and no sessions to delete (DELETE).
    return new Response(null, { status: 405, headers: { Allow: "POST, OPTIONS", ...cors } });
  }

  const version = request.headers.get("mcp-protocol-version");
  if (version && !SUPPORTED_VERSIONS.includes(version)) {
    return json(rpcError(null, INVALID_REQUEST, `Unsupported MCP-Protocol-Version: ${version}`), 400, cors);
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return json(rpcError(null, INVALID_REQUEST, "Request too large"), 413, cors);
  }

  let message;
  try {
    message = JSON.parse(raw);
  } catch {
    return json(rpcError(null, PARSE_ERROR, "Parse error: body must be JSON"), 400, cors);
  }
  if (Array.isArray(message)) {
    return json(rpcError(null, INVALID_REQUEST, "Batch requests are not supported"), 400, cors);
  }

  const started = Date.now();
  const response = handleMessage(message, { log });
  if (response === null) return new Response(null, { status: 202, headers: cors });

  log({
    level: "info",
    method: message.method,
    tool: message.method === "tools/call" ? message.params?.name : undefined,
    isError: response.result?.isError || Boolean(response.error) || undefined,
    ms: Date.now() - started,
  });
  const status = response.error?.code === INVALID_REQUEST ? 400 : 200;
  return json(response, status, cors);
}
