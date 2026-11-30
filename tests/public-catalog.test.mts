import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { promisify } from "node:util";
import { CATALOG_OPERATIONS, runCatalogOperation, SEARCH_LIMIT } from "../lib/public-catalog/catalog";
import { MODERN_VERSION, SERVER_INFO, SUPPORTED_VERSIONS } from "../lib/public-catalog/discovery";
import { REQUESTS_PER_MINUTE } from "../lib/public-catalog/http";
import { getToolById, getToolDirectoryGroups } from "../lib/tool-directory";
import { PDF_TOOLS, POPULAR_TOOLS } from "../lib/tools-data";

const base = process.env.EDITMYPDF_API_URL || "http://localhost:3000";
const cli = promisify(execFile);

async function get(path: string, init?: RequestInit) {
  return fetch(new URL(path, base), { ...init, signal: AbortSignal.timeout(30_000) });
}

async function json(path: string) {
  const response = await get(path);
  assert.equal(response.status, 200, path);
  return response.json();
}

function mcp(method: string, params = {}, headers = {}) {
  return get("/api/mcp", {
    method: "POST",
    headers: { Accept: "application/json, text/event-stream", "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
}

function modernMcp(method: string, params: Record<string, unknown> = {}) {
  return mcp(method, {
    ...params,
    _meta: {
      "io.modelcontextprotocol/protocolVersion": MODERN_VERSION,
      "io.modelcontextprotocol/clientCapabilities": {},
    },
  }, {
    "MCP-Protocol-Version": MODERN_VERSION,
    "Mcp-Method": method,
    ...(method === "tools/call" ? { "Mcp-Name": String(params.name) } : {}),
  });
}

function assertPublicFields(value: unknown) {
  if (value === null || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    assert(!/^(email|contactEmail|token|userId|paymentId|admin|draft|apiKey|verificationToken)$/i.test(key), key);
    assertPublicFields(child);
  }
}

test("catalog shares the homepage matcher, detail lookup and popular list", async () => {
  for (const [file, name] of [
    ["../components/home/ToolDirectory.tsx", "getToolDirectoryGroups"],
    ["../components/tools/ToolPageLayout.tsx", "getToolById"],
    ["../components/home/PopularToolsSection.tsx", "POPULAR_TOOLS"],
  ]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, new RegExp(name));
  }

  const matched = getToolDirectoryGroups("merge pdf").flatMap(group => group.tools);
  const result = await json("/v1/tools?query=merge+pdf&limit=3");
  assert.equal(result.total, matched.length);
  assert.deepEqual(result.items.map((item: { id: string }) => item.id), matched.slice(0, 3).map(tool => tool.id));
  assert.equal((await json("/v1/tools")).items.length, 10);
  assert.equal((await json("/v1/tools?limit=25")).items.length, SEARCH_LIMIT);

  const detail = await json("/v1/tools/merge");
  const tool = getToolById("merge")!;
  assert.equal(detail.name, tool.name);
  assert.equal(detail.description, tool.shortDesc);
  assert.equal(new URL(detail.url).pathname, tool.href);

  const summary = await json("/v1/catalog-summary");
  assert.equal(summary.totalTools, PDF_TOOLS.length);
  assert.deepEqual(summary.popularTools.map((item: { id: string }) => item.id), POPULAR_TOOLS.map(tool => tool.id));
  for (const fixture of [result, detail, summary]) assertPublicFields(fixture);
  const getTool = CATALOG_OPERATIONS.find(operation => operation.name === "get_tool")!;
  for (const item of PDF_TOOLS) assertPublicFields(runCatalogOperation(getTool, { id: item.id }));
});

test("legacy and current MCP advertise and execute the same operations as REST", async () => {
  const init = await mcp("initialize", {
    protocolVersion: "2025-11-25",
    clientInfo: { name: "catalog-test", version: "1.0.0" },
    capabilities: {},
  });
  assert.equal(init.status, 200);
  const initialized = (await init.json()).result;
  assert.equal(initialized.protocolVersion, "2025-11-25");
  assert.equal(initialized.serverInfo.name, SERVER_INFO.name);
  const notification = await get("/api/mcp", {
    method: "POST",
    headers: { Accept: "application/json, text/event-stream", "Content-Type": "application/json", "MCP-Protocol-Version": "2025-11-25" },
    body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
  });
  assert.equal(notification.status, 202);
  assert.equal(await notification.text(), "");

  const discovery = await modernMcp("server/discover");
  assert.equal(discovery.status, 200);
  const discovered = (await discovery.json()).result;
  assert.deepEqual(discovered.supportedVersions, SUPPORTED_VERSIONS);
  assert.equal(discovered.resultType, "complete");
  assert.equal(discovered._meta["io.modelcontextprotocol/serverInfo"].name, SERVER_INFO.name);

  const legacyList = (await (await mcp("tools/list", {}, { "MCP-Protocol-Version": "2025-11-25" })).json()).result;
  const modernList = (await (await modernMcp("tools/list")).json()).result;
  assert.deepEqual(legacyList.tools, modernList.tools);
  const manifest = await json("/.well-known/mcp.json");
  assert.deepEqual(manifest.tools, modernList.tools);
  assert.equal(manifest.authentication, "none");
  assert.equal(new URL(manifest.endpoint).pathname, "/api/mcp");
  assert.equal(manifest.transport, "streamable-http");
  assert.equal((await get("/.well-known/mcp.json", { method: "HEAD" })).status, 200);

  const fixtures = [
    { path: "/v1/tools?query=merge&limit=3", name: "search_tools", arguments: { query: "merge", limit: 3 } },
    { path: "/v1/tools/merge", name: "get_tool", arguments: { id: "merge" } },
    { path: "/v1/catalog-summary", name: "get_catalog_summary", arguments: {} },
  ];
  for (const fixture of fixtures) {
    const reply = await modernMcp("tools/call", { name: fixture.name, arguments: fixture.arguments });
    assert.equal(reply.status, 200);
    const result = (await reply.json()).result;
    assert.equal(result.resultType, "complete");
    assert.deepEqual(result.structuredContent, await json(fixture.path));
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
    assertPublicFields(result.structuredContent);
  }
});

test("OpenAPI and well-known server card describe live routes", async () => {
  const api = await json("/openapi.json");
  assert.equal(api.openapi, "3.1.0");
  assert.deepEqual(Object.keys(api.paths), CATALOG_OPERATIONS.map(operation => operation.path));
  for (const operation of CATALOG_OPERATIONS) {
    const path = operation.path.replace("{id}", "merge");
    assert.equal(api.paths[operation.path].get.operationId, operation.name);
    assert.equal((await get(path)).status, 200, path);
  }

  const aiCatalog = await json("/.well-known/ai-catalog.json");
  const serverCardPath = new URL(aiCatalog.entries[0].url).pathname;
  const cardResponse = await get(serverCardPath);
  assert.equal(cardResponse.status, 200);
  assert.match(cardResponse.headers.get("content-type")!, /^application\/mcp-server-card\+json/);
  const card = await cardResponse.json();
  assert.equal(card.name, SERVER_INFO.name);
  assert.deepEqual(card.remotes[0].supportedProtocolVersions, SUPPORTED_VERSIONS);

  const docs = await get("/mcp");
  assert.equal(docs.status, 200);
  assert.match(await docs.text(), /claude mcp add --transport http editmypdf/);
  assert.equal((await get("/cli")).status, 200);
  const llms = await (await get("/llms.txt")).text();
  for (const path of ["/mcp", "/.well-known/mcp.json", "/openapi.json"]) assert(llms.includes(path));
  const robots = await (await get("/robots.txt")).text();
  assert.match(robots, /Disallow: \/api\//);
  assert.doesNotMatch(robots, /Disallow: \/\.well-known/);
});

test("validation limits results, returns JSON errors and rejects invalid origins", async () => {
  for (const path of ["/v1/tools?limit=26", "/v1/tools?limit=1.5", "/v1/tools?limit=1&limit=2", "/v1/tools?email=a"]) {
    const response = await get(path);
    assert.equal(response.status, 400, path);
    assert.equal((await response.json()).error.code, "invalid_input");
  }
  const missing = await get("/v1/tools/unknown-tool");
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error.code, "not_found");
  const overLimit = await modernMcp("tools/call", { name: "search_tools", arguments: { limit: 26 } });
  assert.equal((await overLimit.json()).result.isError, true);
  const wrongOrigin = await mcp("ping", {}, { Origin: "https://example.com" });
  assert.equal(wrongOrigin.status, 403);
  const wrongMethod = await get("/api/mcp");
  assert.equal(wrongMethod.status, 405);
  assert.equal(wrongMethod.headers.get("allow"), "POST");
  const wrongHeaders = await mcp("server/discover", {}, { "MCP-Protocol-Version": MODERN_VERSION });
  assert.equal((await wrongHeaders.json()).error.code, -32020);
  const oversized = await modernMcp("tools/call", { name: "get_tool", arguments: { id: "x".repeat(17_000) } });
  assert.equal(oversized.status, 413);
});

test("CLI reads the REST endpoint and prints JSON", async () => {
  const { stdout } = await cli(process.execPath, ["packages/editmypdf-catalog/cli.mjs", "get", "merge"], {
    env: { ...process.env, EDITMYPDF_API_URL: base },
    timeout: 20_000,
  });
  assert.deepEqual(JSON.parse(stdout), await json("/v1/tools/merge"));
});

test("rate limiter returns a JSON 429 with Retry-After", async () => {
  let limited: Response | undefined;
  for (let batch = 0; batch < 2 * REQUESTS_PER_MINUTE && !limited; batch += 6) {
    const responses = await Promise.all(Array.from({ length: 6 }, () => get("/v1/catalog-summary")));
    limited = responses.find(response => response.status === 429);
  }
  assert(limited, "Expected the catalog to throttle repeated requests from one IP");
  const seconds = Number(limited.headers.get("retry-after"));
  assert(seconds >= 1 && seconds <= 60);
  assert.equal((await limited.json()).error.code, "rate_limited");
});
