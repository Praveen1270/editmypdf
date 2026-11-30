import { isIP } from "node:net";
import { CATALOG_OPERATIONS, CatalogError, runCatalogOperation, type CatalogOperationName } from "./catalog";

export const REQUESTS_PER_MINUTE = 60;
const WINDOW_MS = 60_000;
const MAX_IPS = 10_000;
let windowEnds = 0;
let overflowCount = 0;
const counts = new Map<string, number>();

export function catalogRetryAfter(request: Request, now = Date.now()): number | undefined {
  if (now >= windowEnds) {
    windowEnds = (Math.floor(now / WINDOW_MS) + 1) * WINDOW_MS;
    counts.clear();
    overflowCount = 0;
  }
  const forwarded = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for")?.trim() : undefined;
  const ip = forwarded && isIP(forwarded) ? forwarded : "unidentified";
  const prior = counts.get(ip);
  const overflow = prior === undefined && counts.size >= MAX_IPS;
  const used = overflow ? overflowCount : prior ?? 0;
  if (used >= REQUESTS_PER_MINUTE) return Math.ceil((windowEnds - now) / 1000);
  if (overflow) overflowCount++;
  else counts.set(ip, used + 1);
}

const restHeaders = {
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Expose-Headers": "Retry-After",
};

function restError(code: string, message: string, status: number, headers: Record<string, string> = {}) {
  return Response.json({ error: { code, message } }, { status, headers: { ...restHeaders, ...headers } });
}

export async function catalogGet(name: CatalogOperationName, request: Request, pathArgs: Record<string, string> = {}) {
  const retryAfter = catalogRetryAfter(request);
  if (retryAfter !== undefined) {
    return restError("rate_limited", "Too many catalog requests.", 429, { "Retry-After": String(retryAfter) });
  }
  try {
    const operation = CATALOG_OPERATIONS.find(item => item.name === name)!;
    const args = new Map(Object.entries(pathArgs));
    for (const [key, value] of new URL(request.url).searchParams) {
      if (args.has(key)) throw new CatalogError("invalid_input", "Each argument can appear only once.");
      args.set(key, value);
    }
    return Response.json(runCatalogOperation(operation, Object.fromEntries(args), true), { headers: restHeaders });
  } catch (error) {
    if (error instanceof CatalogError) {
      return restError(error.code, error.message, error.code === "not_found" ? 404 : 400);
    }
    return restError("internal_error", "The catalog could not complete the request.", 500);
  }
}
