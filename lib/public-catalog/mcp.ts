import { SITE_CONFIG } from "../site-config";
import { asObject, CATALOG_OPERATIONS, CatalogError, runCatalogOperation } from "./catalog";
import { LEGACY_VERSIONS, listMcpTools, MODERN_VERSION, SERVER_INFO, SUPPORTED_VERSIONS } from "./discovery";
import { catalogRetryAfter } from "./http";

type RequestId = string | number | null;
const MAX_BODY_BYTES = 16_384;
const capabilities = { tools: {} };
const instructions = "Read the public EditMyPDF tool directory and follow the returned URLs to open tools.";
const protocolKey = "io.modelcontextprotocol/protocolVersion";

function rpc(body: object, status = 200, headers: Record<string, string> = {}) {
  return Response.json({ jsonrpc: "2.0", ...body }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function rpcError(id: RequestId, code: number, message: string, status = 200, data?: object) {
  return rpc({ id, error: { code, message, ...(data ? { data } : {}) } }, status);
}

function originAllowed(request: Request) {
  const origin = request.headers.get("origin");
  if (origin === null || origin === SITE_CONFIG.url) return true;
  if (process.env.VERCEL === "1" && origin === `https://${process.env.VERCEL_URL}`) return true;
  const local = new URL(request.url);
  return ["localhost", "127.0.0.1", "[::1]"].includes(local.hostname) && origin === local.origin;
}

function acceptsMcp(request: Request) {
  const types = (request.headers.get("accept") ?? "").split(",").flatMap(item => {
    const [type, ...parameters] = item.trim().toLowerCase().split(";");
    const quality = parameters.find(parameter => parameter.trim().startsWith("q="));
    return quality && !(Number(quality.trim().slice(2)) > 0) ? [] : [type.trim()];
  });
  return types.includes("application/json") && types.includes("text/event-stream");
}

async function readBody(request: Request) {
  if (!request.body) throw new SyntaxError();
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode()) as unknown;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) throw new RangeError();
      body += decoder.decode(value, { stream: true });
    }
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}

function decodedName(value: string | null) {
  const match = value?.match(/^=\?base64\?([A-Za-z0-9+/]+={0,2})\?=$/);
  if (!match) return value;
  const bytes = Buffer.from(match[1], "base64");
  if (bytes.toString("base64") !== match[1]) return null;
  return bytes.toString("utf8");
}

export function mcpUnsupportedMethod(request: Request) {
  if (!originAllowed(request)) return rpcError(null, -32000, "Origin is not allowed.", 403);
  return rpc({ id: null, error: { code: -32000, message: "Use POST for this MCP endpoint." } }, 405, { Allow: "POST" });
}

export async function mcpPost(request: Request) {
  if (!originAllowed(request)) return rpcError(null, -32000, "Origin is not allowed.", 403);
  const retryAfter = catalogRetryAfter(request);
  if (retryAfter !== undefined) {
    return rpc({
      id: null,
      error: { code: -32000, message: "Too many catalog requests.", data: { code: "rate_limited" } },
    }, 429, { "Retry-After": String(retryAfter) });
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return rpcError(null, -32600, "Content-Type must be application/json.", 415);
  }
  if (!acceptsMcp(request)) {
    return rpcError(null, -32600, "Accept must include application/json and text/event-stream.", 406);
  }
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    return rpcError(null, -32600, "Request body exceeds 16 KiB.", 413);
  }

  let body;
  try {
    body = asObject(await readBody(request));
  } catch (error) {
    return error instanceof RangeError
      ? rpcError(null, -32600, "Request body exceeds 16 KiB.", 413)
      : rpcError(null, -32700, "Invalid JSON.", 400);
  }
  const method = body?.method;
  const rawId = body?.id;
  const id = typeof rawId === "string" || (typeof rawId === "number" && Number.isFinite(rawId)) ? rawId : null;
  const params = asObject(body?.params);
  if (body?.jsonrpc !== "2.0" || typeof method !== "string" || (rawId !== undefined && id === null)) {
    return rpcError(null, -32600, "Expected one JSON-RPC request or notification.", 400);
  }
  if (body.params !== undefined && !params) return rpcError(id, -32602, "Parameters must be an object.", 400);

  const headerVersion = request.headers.get("mcp-protocol-version");
  const meta = asObject(params?._meta);
  const version = meta?.[protocolKey];
  const modern = version !== undefined || (headerVersion !== null && !LEGACY_VERSIONS.includes(headerVersion))
    || method === "server/discover";
  if (modern) {
    if (typeof version !== "string" || version !== headerVersion || method !== request.headers.get("mcp-method")
      || (method === "tools/call" && (typeof params?.name !== "string" || decodedName(request.headers.get("mcp-name")) !== params.name))) {
      return rpcError(id, -32020, "MCP request headers must match the body.", 400);
    }
    if (version !== MODERN_VERSION) {
      return rpcError(id, -32022, "Unsupported protocol version.", 400, { requested: version, supported: SUPPORTED_VERSIONS });
    }
    if (!asObject(meta?.["io.modelcontextprotocol/clientCapabilities"])) {
      return rpcError(id, -32602, "Client capabilities are required in request metadata.", 400);
    }
  }
  if (id === null) {
    if (!modern && (method === "notifications/initialized" || method === "notifications/cancelled")) {
      return new Response(null, { status: 202, headers: { "Cache-Control": "no-store" } });
    }
    return rpcError(null, -32600, "This method requires a request ID.", 400);
  }

  function success(result: object) {
    return rpc({
      id,
      result: modern ? {
        resultType: "complete",
        ...result,
        _meta: { "io.modelcontextprotocol/serverInfo": SERVER_INFO },
      } : result,
    });
  }

  switch (method) {
    case "initialize":
      if (modern) break;
      if (typeof params?.protocolVersion !== "string" || !asObject(params.capabilities) || !asObject(params.clientInfo)) {
        return rpcError(id, -32602, "Initialize requires protocolVersion, capabilities and clientInfo.");
      }
      return success({
        protocolVersion: LEGACY_VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : LEGACY_VERSIONS[0],
        capabilities,
        serverInfo: SERVER_INFO,
        instructions,
      });
    case "server/discover":
      return success({ supportedVersions: SUPPORTED_VERSIONS, capabilities, instructions });
    case "ping":
      return success({});
    case "tools/list":
      if (params?.cursor !== undefined) return rpcError(id, -32602, "This catalog has no continuation cursor.");
      return success({ tools: listMcpTools() });
    case "tools/call": {
      const operation = CATALOG_OPERATIONS.find(item => item.name === params?.name);
      if (!operation) return rpcError(id, -32602, "Unknown tool name.");
      try {
        const data = runCatalogOperation(operation, params?.arguments === undefined ? {} : params.arguments);
        return success({
          content: [{ type: "text", text: JSON.stringify(data) }],
          structuredContent: data,
        });
      } catch (error) {
        if (!(error instanceof CatalogError)) return rpcError(id, -32603, "The catalog could not complete the request.", 500);
        return success({
          isError: true,
          content: [{ type: "text", text: JSON.stringify({ error: { code: error.code, message: error.message } }) }],
        });
      }
    }
  }
  return rpcError(id, -32601, "Method not found.", modern ? 404 : 200);
}
