#!/usr/bin/env node
import { parseArgs } from "node:util";

const usage = [
  "editmypdf-catalog search [--query <words>] [--limit <1-25>]",
  "editmypdf-catalog get <tool-id>",
  "editmypdf-catalog summary",
];

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      query: { type: "string" },
      limit: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help || process.argv.length === 2) {
    console.log(usage.join("\n"));
  } else {
    const [command, id] = positionals;
    const base = new URL(process.env.EDITMYPDF_API_URL || "https://editmypdf.co.in");
    if (!["http:", "https:"].includes(base.protocol) || base.username || base.password) {
      throw new Error("EDITMYPDF_API_URL must be an HTTP or HTTPS URL without credentials.");
    }
    const hasSearchOptions = values.query !== undefined || values.limit !== undefined;
    let url;

    if (command === "search" && positionals.length === 1) {
      url = new URL("/v1/tools", base);
      if (values.query !== undefined) url.searchParams.set("query", values.query);
      if (values.limit !== undefined) url.searchParams.set("limit", values.limit);
    } else if (command === "get" && positionals.length === 2 && !hasSearchOptions) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error("Use a tool ID returned by search.");
      url = new URL("/v1/tools/" + encodeURIComponent(id), base);
    } else if (command === "summary" && positionals.length === 1 && !hasSearchOptions) {
      url = new URL("/v1/catalog-summary", base);
    } else {
      throw new Error(usage.join("\n"));
    }

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    const body = await response.json().catch(() => ({
      error: { code: "invalid_response", message: `Expected JSON from the catalog (HTTP ${response.status}).` },
    }));
    console.log(JSON.stringify(body, null, 2));
    if (!response.ok || body?.error) process.exitCode = 1;
  }
} catch (error) {
  console.log(JSON.stringify({ error: { code: "cli_error", message: error.message } }));
  process.exitCode = 1;
}
