import { MetadataRoute } from "next";
import { PDF_TOOLS } from "@/lib/tools-data";
import { SITE_CONFIG } from "@/lib/site-config";

import { guideEntries } from "@/lib/guides";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_CONFIG.url;

  // Core informational pages
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/` },
    { url: `${baseUrl}/about` },
    { url: `${baseUrl}/privacy-policy` },
    { url: `${baseUrl}/terms` },
    { url: `${baseUrl}/contact` },
    { url: `${baseUrl}/disclaimer` },
    { url: `${baseUrl}/cookie-policy` },
    { url: `${baseUrl}/faq` },
    { url: `${baseUrl}/how-it-works` },
    { url: `${baseUrl}/security` },
    { url: `${baseUrl}/accessibility` },
    { url: `${baseUrl}/mcp` },
    { url: `${baseUrl}/cli` },
  ];

  // All PDF tools (exclude workflow preset URLs, which are query variants of /workflows)
  const toolRoutes: MetadataRoute.Sitemap = PDF_TOOLS.filter((tool) => !tool.href.includes("?")).map((tool) => ({
    url: `${baseUrl}${tool.href}`,
  }));

  const now = new Date();
  return [...staticRoutes, ...toolRoutes].map((r) => ({
    ...r,
    lastModified: now,
  })).concat(guideEntries().map(g => ({ url: baseUrl + g.path, lastModified: new Date(g.date) })));
}
