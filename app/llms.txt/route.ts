import { listMarkdownRoutes } from "@/lib/md/registry";
import { SITE_CONFIG } from "@/lib/site-config";
import { CLI_URL, DOCS_URL, OPENAPI_URL } from "@/lib/public-catalog/discovery";

export const dynamic = "force-dynamic";

export async function GET() {
  const routes = listMarkdownRoutes();

  const coreRoutes = routes.filter((r) => r.inLlmsFull && (r.category === "core" || r.category === "informational"));
  const toolRoutes = routes.filter((r) => r.category === "tool");
  const legalRoutes = routes.filter((r) => r.category === "legal");

  const lines: string[] = [
    `# ${SITE_CONFIG.name}`,
    ``,
    `> ${SITE_CONFIG.description}`,
    ``,
    `${SITE_CONFIG.aiSummary} Contact: ${SITE_CONFIG.contactEmail}.`,
    ``,
    `## Core pages`,
    ...coreRoutes.map((r) => `- [${r.title}](${r.mdUrl}): ${r.description}`),
    ``,
    `- [Free tools and limits](${SITE_CONFIG.url}/faq#free-limits): Editing, merging and compression limits.`,
    ``,
    `## Guides (available separately)`,
    ...routes.filter(r => !r.inLlmsFull).map(r => `- [${r.title}](${r.mdUrl})`),
    ``,
    `## PDF Tools`,
    ...toolRoutes.slice(0, 50).map((r) => `- [${r.title}](${r.mdUrl}): ${r.description}`),
  ];

  if (toolRoutes.length > 50) {
    lines.push(
      `- [All ${toolRoutes.length} Tools](${SITE_CONFIG.url}/api/md/_catalog): All tool routes. The homepage also lists workflow presets.`
    );
  }

  lines.push(
    ``,
    `## Machine-readable`,
    `- [MCP and public API](${DOCS_URL}): Read-only catalog documentation and client setup`,
    `- [MCP discovery](${SITE_CONFIG.url}/.well-known/mcp.json): Endpoint and available tool schemas`,
    `- [OpenAPI](${OPENAPI_URL}): Public REST paths and response schemas`,
    `- [Catalog CLI](${CLI_URL}): Terminal commands for the public catalog`,
    `- [Full content](${SITE_CONFIG.url}/llms-full.txt): Core pages, tools and policies in one file. Guides are linked separately above.`,
    `- [Markdown catalog](${SITE_CONFIG.url}/api/md/_catalog): JSON and markdown registry of all routes`,
    `- [Sitemap](${SITE_CONFIG.url}/sitemap.xml): Machine-readable XML sitemap of HTML pages`,
    `- [AI usage policy](${SITE_CONFIG.url}/ai.txt): Policy and licensing terms for AI crawlers and agents`,
    ``,
    `## Optional`,
    ...legalRoutes.map((r) => `- [${r.title}](${r.mdUrl}): ${r.description}`)
  );

  const text = lines.join("\n") + "\n";

  return new Response(text, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
