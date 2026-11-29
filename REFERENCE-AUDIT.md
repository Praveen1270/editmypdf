# ihatepdf comparison and correctness audit

Investigation date: 2026-11-29. Target: https://www.ihatepdf.cv/ . Existing implementation: EditMyPDF in this repository.

## Evidence and boundaries

Read the installed `reverse-engineer-anything` skill and its connection/runtime guides. No REA MCP tools were advertised in this session. Attempted `rea-agents@latest doctor --client codex --json`; npm could not finish acquisition (ENOENT/EPERM/ENOTEMPTY cache errors). Package 6.10.1 also declares Node ^22.23.4 / ^24.22.1 / >=26.12.1; installed Node is 22.14.0. No client configuration or system runtime was changed. No REA Evidence IDs were produced.

Ordinary HTTP capture downloaded the public entry HTML and 114 JavaScript assets named by its entry bundle, without executing the downloaded code. Run `npx tsx scripts/reference-inventory.mts` to repeat capture and generate `.audit/ihatepdf/inventory.json`. It records the capture time, source URLs, SHA-256 digests, failed downloads and all 84 local catalog entries, including their routes and engine imports. Raw third-party assets are ignored by Git. Transitive assets are not a complete dependency inventory; chunk names alone do not establish functionality.

Observed reference TIFF controls in `PdfToTiffTool-BwJM2Z6n.js`: multiple input PDFs, page selection, individual/multipage output, 150–600 DPI, fax dimensions, RGB/grayscale/monochrome, threshold/dithering, LZW/Deflate/PackBits/uncompressed and G4 options. Its rendering code processes image strips and checks cancellation. These are static observations, not independently tested outputs. Our encoder remains uncompressed and renders whole pages, so TIFF parity is partial.

## Correctness fixes

| Area | Failure addressed | Verification |
| --- | --- | --- |
| Crop | Existing CropBox origins and page rotation were ignored; invalid margins accepted | `tests/verify-core-edge-cases.mjs` |
| Split spreads | Reusing copied page objects could make both halves share the second CropBox; displayed rotation ignored | `tests/verify-core-edge-cases.mjs` |
| Bookmark/section splitting | Introductory pages could be dropped; numeric bookmark destinations and invalid ranges mishandled | Static fix; bookmark runtime coverage remains open |
| TIFF | Missing DPI units and unaligned subsequent page directories after odd pixel lengths | `tests/verify-tiff.mjs`, independent byte-level tag/strip assertions |
| File selection | Reusing a loaded document bypassed the shared size/type validation and recent-file handling | Shared validation path; type check |
| CSV/Excel/PPTX | See conversion regression suite for preserved long cells, formatting and presentation ordering | `tests/verify-conversion-regressions.mjs` |
| Images to PDF | Cover mode painted into margins; PNG/JPEG without MIME types unnecessarily required browser decoding | Clip printable bounds and detect PNG/JPEG signatures; conversion regressions passed |

## Verification baseline

- General tools: 50/50 passed after core fixes.
- Editor fixtures: 89/89 passed, including rotated, scanned, 100-page, Latin and Indic documents. The older TOOL-AUDIT.md 88/89 result is superseded for this run.
- Markdown: 91 public routes and content negotiation passed; three documented client-only routes skipped.
- Core edge-case and TIFF regression suites passed.
- Conversion regression suite and TypeScript check passed. Run `npm run test:regressions` for all three focused output suites, and `npm run audit:reference` to repeat the reference capture.
- Production `npm run build` passed: compiled, type-checked and generated all 98 static pages. `git diff --check` passed.

These checks do not prove every tool perfect. Every local catalog entry in the captured inventory is explicitly marked runtime-parity unverified until its reference interaction and output have been compared.

## Remaining work

1. Restore a supported REA CLI/runtime or connect its MCP server, then retain actual REA Evidence for selected shipped assets/scenarios.
2. Exercise browser engine harness `tests/BrowserToolSmoke.tsx`; existing Node tests do not cover canvas rendering or OCR downloads.
3. Compare every reference tool using synthetic fixtures: encrypted, rotated/cropped, scanned, multilingual, form-bearing and large documents; verify output content and geometry as well as successful downloads.
4. Close feature gaps: TIFF compression/streaming, complex Word/PowerPoint/HTML layout fidelity, real translation, audio processing and PDF/A independent conformance validation. Catalog copy or structural flags alone cannot establish these capabilities.
5. Verify phone layouts, keyboard interaction, cancellation, repeated input changes and memory cleanup across the complete catalog.
