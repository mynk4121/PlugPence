// PlugPence MCP endpoint: https://<site>/mcp
// Stateless and read-only: no API keys, no database, no outside services.
import { handleHttp } from "../lib/mcp.mjs";

const extraOrigins = (process.env.MCP_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export default (request) =>
  handleHttp(request, {
    siteUrl: process.env.URL, // set by Netlify to the site's main URL
    extraOrigins,
    log: (entry) => console.log(JSON.stringify({ fn: "mcp", ...entry })),
  });

export const config = { path: "/mcp" };
