import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site-config";
import { generatePageMetadata } from "@/lib/seo";

export const metadata = generatePageMetadata({
  title: "Public Tool Catalog CLI",
  description: "Search the EditMyPDF catalog from your terminal. List tools, inspect their supported inputs and find the matching browser tool using the CLI.",
  canonical: "/cli",
  includeMarkdown: false,
});

const commands = [
  "npx --yes --package=./packages/editmypdf-catalog editmypdf-catalog search --query merge --limit 3",
  "node packages/editmypdf-catalog/cli.mjs get merge",
  "node packages/editmypdf-catalog/cli.mjs summary",
].join("\n");

export default function CliPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-8 px-5 py-12 sm:px-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">EditMyPDF catalog CLI</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The CLI reads the public REST endpoints and prints JSON. It requires Node.js 20 or later and no API key.
        </p>
      </header>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Run from a checkout</h2>
        <p>Run these commands from the root of the <a className="text-primary underline" href={SITE_CONFIG.githubUrl}>EditMyPDF repository</a>.</p>
        <pre className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-4 text-sm"><code>{commands}</code></pre>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The CLI uses <code>{SITE_CONFIG.url}</code> by default. Set <code>EDITMYPDF_API_URL</code> to your local origin
          when testing a development build. Successful responses go to standard output as JSON.
        </p>
      </section>
      <nav aria-label="API documentation" className="flex gap-4 text-sm text-primary">
        <Link className="underline" href="/mcp">MCP and API docs</Link>
        <a className="underline" href="/openapi.json">OpenAPI document</a>
      </nav>
    </article>
  );
}
