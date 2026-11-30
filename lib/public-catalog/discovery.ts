import { SITE_CONFIG } from "../site-config";
import { CATALOG_OPERATIONS, inputSchema } from "./catalog";

export const MCP_URL = `${SITE_CONFIG.url}/api/mcp`;
export const DOCS_URL = `${SITE_CONFIG.url}/mcp`;
export const CLI_URL = `${SITE_CONFIG.url}/cli`;
export const OPENAPI_URL = `${SITE_CONFIG.url}/openapi.json`;
export const SERVER_CARD_PATH = "/.well-known/mcp/server-card.json";
export const SERVER_CARD_TYPE = "application/mcp-server-card+json";
export const MODERN_VERSION = "2026-07-28";
export const LEGACY_VERSIONS = ["2025-11-25", "2025-06-18"];
export const SUPPORTED_VERSIONS = [MODERN_VERSION, ...LEGACY_VERSIONS];
export const SERVER_INFO = {
  name: "in.co.editmypdf/catalog",
  title: "EditMyPDF Catalog",
  version: "1.0.0",
  description: "Search and read the public EditMyPDF tool catalog.",
};

export function listMcpTools() {
  return CATALOG_OPERATIONS.map(operation => ({
    name: operation.name,
    description: operation.description,
    inputSchema: inputSchema(operation),
    outputSchema: operation.outputSchema,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }));
}

export function mcpManifest() {
  return {
    ...SERVER_INFO,
    endpoint: MCP_URL,
    transport: "streamable-http",
    endpoints: [{ url: MCP_URL, transport: "streamable-http", capabilities: ["tools"], auth: { type: "none" } }],
    authentication: "none",
    protocolVersions: SUPPORTED_VERSIONS,
    documentation: DOCS_URL,
    openapi: OPENAPI_URL,
    serverCard: SITE_CONFIG.url + SERVER_CARD_PATH,
    tools: listMcpTools(),
  };
}

export function serverCard() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    ...SERVER_INFO,
    websiteUrl: DOCS_URL,
    remotes: [{ type: "streamable-http", url: MCP_URL, supportedProtocolVersions: SUPPORTED_VERSIONS }],
  };
}

export function aiCatalog() {
  return {
    specVersion: "1.0",
    entries: [{
      identifier: "urn:air:editmypdf.co.in:mcp:catalog",
      type: SERVER_CARD_TYPE,
      url: SITE_CONFIG.url + SERVER_CARD_PATH,
    }],
  };
}

const errorSchema = {
  type: "object",
  required: ["error"],
  properties: {
    error: {
      type: "object",
      required: ["code", "message"],
      properties: { code: { type: "string" }, message: { type: "string" } },
    },
  },
};

export function openApiDocument() {
  const jsonError = { "application/json": { schema: errorSchema } };
  return {
    openapi: "3.1.0",
    info: { title: SERVER_INFO.title, version: SERVER_INFO.version, description: SERVER_INFO.description },
    servers: [{ url: SITE_CONFIG.url }],
    externalDocs: { url: DOCS_URL },
    paths: Object.fromEntries(CATALOG_OPERATIONS.map(operation => [operation.path, {
      get: {
        operationId: operation.name,
        description: operation.description,
        security: [],
        parameters: Object.entries(operation.fields).map(([name, { description, ...schema }]) => {
          const isPath = "pathField" in operation && operation.pathField === name;
          return { name, in: isPath ? "path" : "query", required: isPath, description, schema };
        }),
        responses: {
          "200": { description: "Public catalog result", content: { "application/json": { schema: operation.outputSchema } } },
          "400": { description: "Invalid arguments", content: jsonError },
          ...(operation.name === "get_tool" ? { "404": { description: "Unknown tool ID", content: jsonError } } : {}),
          "429": {
            description: "Rate limit exceeded",
            headers: { "Retry-After": { description: "Seconds until the next window", schema: { type: "integer" } } },
            content: jsonError,
          },
          "500": { description: "Catalog request failed", content: jsonError },
        },
      },
    }])),
  };
}

export function discoveryResponse(document: object, type = "application/json") {
  return Response.json(document, {
    headers: { "Content-Type": type, "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" },
  });
}
