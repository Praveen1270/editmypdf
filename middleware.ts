import { NextResponse, type NextRequest } from "next/server";
import { prefersMarkdown } from "@/lib/md/negotiate";
import { listMarkdownRoutes, normalizePath } from "@/lib/md/registry";
import { SITE_CONFIG } from "@/lib/site-config";

const DESCRIBED_BY_LINK = `<${SITE_CONFIG.url}/llms.txt>; rel="describedby", <${SITE_CONFIG.url}/llms-full.txt>; rel="describedby", <${SITE_CONFIG.url}/ai.txt>; rel="describedby"`;

// Explicit allowlist of public content routes eligible for Accept: text/markdown negotiation
const ALLOWED_NEGOTIATION_PATHS = new Set<string>(
  listMarkdownRoutes().filter(r => !r.path.startsWith("/guides/")).map((r) => r.path)
);

const EXCLUDED_PREFIXES = ["/api/", "/_next/", "/.well-known/"];

const EXCLUDED_EXACT = new Set([
  "/AGENTS.md",
  "/llms.txt",
  "/llms-full.txt",
  "/ai.txt",
  "/robots.txt",
  "/sitemap.xml",
  "/favicon.ico",
  "/manifest.webmanifest",
  "/logo.png",
  "/logo.svg",
  "/icon.svg",
  "/icon-512.png",
  "/sw.js",
]);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Pass through excluded system/static paths untouched
  if (
    EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    EXCLUDED_EXACT.has(pathname) ||
    pathname.match(/\.(png|jpg|jpeg|gif|webp|svg|ico|css|js|map|webmanifest)$/i)
  ) {
    return NextResponse.next();
  }

  // 2. Explicit .md suffix (e.g. /index.md, /pricing.md -> /api/md/...)
  if (pathname.endsWith(".md")) {
    const rawSlug = pathname.slice(1, -3);
    const targetSlug = rawSlug === "" ? "index" : rawSlug;

    const rewriteUrl = new URL(`/api/md/${targetSlug}`, request.url);
    const rewriteHeaders = new Headers(request.headers);

    const response = NextResponse.rewrite(rewriteUrl, {
      request: {
        headers: rewriteHeaders,
      },
    });

    // The Markdown handler supplies the canonical Link header.
    return response;
  }

  // 3. Content negotiation via Accept header (strictly gated by explicit content allowlist)
  const normalizedPath = normalizePath(pathname);
  const acceptHeader = request.headers.get("accept");
  const negotiable = normalizedPath.startsWith("/guides/") || ALLOWED_NEGOTIATION_PATHS.has(normalizedPath);
  if (negotiable && prefersMarkdown(acceptHeader)) {
    const targetSlug = normalizedPath === "/" ? "index" : normalizedPath.slice(1);
    const rewriteUrl = new URL(`/api/md/${targetSlug}`, request.url);

    const rewriteHeaders = new Headers(request.headers);
    rewriteHeaders.set("x-md-negotiated", "1");

    const response = NextResponse.rewrite(rewriteUrl, {
      request: {
        headers: rewriteHeaders,
      },
    });

    // The Markdown handler supplies the canonical Link header.
    return response;
  }

  // 4. Default HTML response — attach describedby discovery Link header
  const response = NextResponse.next();
  if (negotiable) response.headers.append("Vary", "Accept");
  const existingLink = response.headers.get("Link");
  if (existingLink) {
    response.headers.set("Link", `${existingLink}, ${DESCRIBED_BY_LINK}`);
  } else {
    // The Markdown handler supplies the canonical Link header.
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
