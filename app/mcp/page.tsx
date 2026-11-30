import Link from "next/link";
import { CATALOG_OPERATIONS } from "@/lib/public-catalog/catalog";
import { MCP_URL, SUPPORTED_VERSIONS } from "@/lib/public-catalog/discovery";
import { REQUESTS_PER_MINUTE } from "@/lib/public-catalog/http";
import { generatePageMetadata } from "@/lib/seo";

export const metadata = generatePageMetadata({
  title: "MCP and Public Tool API",
  description: "Connect an MCP client to the public EditMyPDF catalog or use its read-only JSON API. Look up tool descriptions, supported file types and browser tool links.",
  canonical: "/mcp",
  includeMarkdown: false,
});

const cursor = JSON.stringify({ mcpServers: { editmypdf: { url: MCP_URL } } }, null, 2);
const claude = `claude mcp add --transport http editmypdf ${MCP_URL}`;

export default function McpPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-8 px-5 py-12 sm:px-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">EditMyPDF MCP and API</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Search and read the same tool catalog you see on the homepage. Reads are public and require no API key.
          Open a tool’s page to process your document in the browser.
        </p>
      </header>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Connect an MCP client</h2>
        <p>Use Streamable HTTP at <code className="break-all">{MCP_URL}</code>.</p>
        <h3 className="font-semibold">Cursor</h3>
        <p>Add this entry to your project’s <code>.cursor/mcp.json</code>.</p>
        <pre className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-4 text-sm"><code>{cursor}</code></pre>
        <h3 className="font-semibold">Claude Code</h3>
        <pre className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-4 text-sm"><code>{claude}</code></pre>
        <p className="text-sm text-muted-foreground">Supported MCP revisions are {SUPPORTED_VERSIONS.join(", ")}.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Available tools</h2>
        <dl className="divide-y divide-border border-y border-border">
          {CATALOG_OPERATIONS.map(operation => (
            <div key={operation.name} className="py-3">
              <dt className="font-mono text-sm">{operation.name}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                {operation.description} <code>GET {operation.path}</code>
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The limit is {REQUESTS_PER_MINUTE} requests per minute per IP per running instance. A limit response returns
          HTTP <code>429</code> with a <code>Retry-After</code> header. Requests without a trusted IP share one bucket.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          <code>robots.txt</code> disallows crawling <code>/api/</code>. Configured MCP clients can connect directly
          to the endpoint above. The discovery files and REST paths are available outside that prefix.
        </p>
      </section>
      <nav aria-label="Catalog documentation and discovery" className="flex flex-wrap gap-4 text-sm text-primary">
        <Link className="underline" href="/cli">CLI</Link>
        <a className="underline" href="/openapi.json">OpenAPI</a>
        <a className="underline" href="/.well-known/mcp.json">MCP discovery</a>
        <a className="underline" href="/.well-known/ai-catalog.json">AI catalog</a>
        <a className="underline" href="/llms.txt">llms.txt</a>
        <a className="underline" href="/llms-full.txt">Markdown pages</a>
        <a className="underline" href="/ai.txt">AI usage policy</a>
      </nav>
    </article>
  );
}
