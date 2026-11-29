# Repository audit and implementation plan

29 November 2026. Scope is the tracked Next.js application at the repository root. The untracked reference checkout is a separate project.

The catalog inventory lists 84 entries, including four workflow shortcuts, across 80 route paths. Of those entries 73 belong to the primary tool list. Existing audit files record successful synthetic engine checks, but explicitly leave some routes without browser scenarios. See tool-coverage.md and testing-report.md for the evidence applicable to this redesign.

| Area | Finding and planned change |
| --- | --- |
| Rendering | Next.js 15 App Router, React 19, strict TypeScript and Tailwind. Static route metadata, sitemap, robots, redirects, Markdown and JSON-LD already exist. Retain the routes and replace global privacy claims. |
| Directory | The sidebar and top utility bar are mounted. Another header/footer implementation exists. Search and shortcuts compete for space. Build a compact registry-driven directory with category navigation and sibling favorite controls. |
| Workspaces | Most routes share the layout, drop target and result controls. File checks rely on MIME/extension, some labels promise local processing even for online tools, and page grids can render an entire document at once. Address at shared entry points. |
| Processing | lib/pdf contains separate engines, including PDF.js rendering, pdf-lib manipulation, Office parsers, OCR and encryption. The API route serves Markdown. Optional AI, translation, speech and peer features cross the browser boundary. Preserve the existing engines and explicit external opt-in. |
| Mobile | Sidebar and fixed-height scrolling compete for space on small screens. Organizer controls are small and thumbnails expensive. Verify touch alternatives and width-dependent overflow with rendered pages. |
| Performance | PDF.js imports on demand, but the service worker precaches its worker on first visit. Fix the precache and narrow caching to same-origin public assets. |
| Privacy and security | Existing privacy copy contradicts Microsoft Clarity, Vercel Analytics, optional third-party requests and local business storage. npm audit --omit=dev reported four high and one critical affected production packages. Review fixes and record residual exposure. |
| Verification | Existing engine, editor and focused regression tests are valuable. The development-only tool harness exercises browser engines. The package lacks a configured reproducible cross-engine Playwright suite and lint setup. Add these and independently check downloaded outputs. |

Implementation order: establish reference observations and baseline; build the shared design and directory; revise tool workspaces and input handling; exercise existing tools and address gaps; run responsive, browser, type, lint, engine and production checks. Record unsupported behavior separately from successful fixtures.

## Dependency remediation

The lockfile now resolves Next.js 15.5.29, the official SheetJS CE 0.20.3 distribution, and updated transitive image-size and PostCSS packages. npm audit reported zero known vulnerabilities after the update. Development additions are Playwright Test, ESLint, eslint-config-next and tsx. No runtime dependency was added. Removed unused direct declarations for highlight.js and the TipTap underline extension. The latter remains available through StarterKit.
