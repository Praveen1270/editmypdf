# Release verification

29 November 2026, Windows, local production server. The build generated 99 pages and all 80 distinct tool paths returned HTTP 200. Generated HTML on all 80 paths contains the expected canonical URL. Search rankings and the publicly deployed site were not measured.

| Check | Result |
| --- | --- |
| TypeScript and lint | TypeScript passed. ESLint exited successfully with 12 warnings about hook dependencies, image elements and a module export. |
| General engine suite | 50/50 checks passed. |
| Editor | 82 fixture assertions passed plus the editor font regression script. Fixtures include scans, 100 pages, rotations, mixed fonts and Indic text. |
| Focused regressions | Crop and page operations, Office and HTML conversions, TIFF round trips, streaming, translations, encryption errors, font geometry and invoice calculations passed. |
| Markdown | 91 addressable pages and all seven content-negotiation checks passed. Four explicitly internal or browser-only routes are excluded. |
| Browser engine harness | 86/86 output and edge-case checks on each of Chromium, Firefox and WebKit (258 passes, zero final failures). The first run uncovered a JPEG decoder object-type mismatch; the repaired extractor is checked against the PNG dimensions and sampled pixels. The redaction check removes colored text pixels on a rotated, cropped page and preserves an unrelated marker. |
| Public Playwright workflows | 82 distinct public scenario/browser combinations passed across the full suite and targeted rerun. The 84-case sweep recorded 81 passes, one WebKit download-event timeout and two intentional skips (the Chromium-only offline test). After waiting for the download action to become available before timing the download, all 12 workflow preset/browser combinations passed with parsed outputs. Earlier validation also fixed two test assertions and reran a Firefox extraction timeout. |
| Service worker | A fresh Chromium profile installed the production worker without precaching the PDF engine. A previously visited privacy page loaded with the network offline. |
| Width sweep | The final package passed 640 Chromium route/width checks across all 80 tool paths at 320, 375, 390, 430, 768, 1024, 1440 and 1920 CSS pixels. No document-level horizontal overflow, missing headings, page errors or canonical failures. This rerun includes fixes to the whiteboard controls and server-rendered workflow heading. |
| Supply chain | npm audit, including development dependencies, reported zero known vulnerabilities after upgrades. |
| Production build | Passed, 99 pages. The release build reported 22.5 seconds for compilation, 5.2 kB homepage route code and 149 kB first-load JavaScript for the homepage. |

## Browser evidence

The public workflows validate downloaded content. Additional production checks recovered two known pages after removing the PDF cross-reference table, rejected encrypted repair inputs, verified duplicate-named ZIP members byte-for-byte, and exported recognized text from a synthetic photo. All nine scenario/browser combinations passed. Cases include merge order, split ranges, password enforcement and authorized unlock, workflow presets, invoice totals, PNG pixel data, a typed transcript, local summary sentences, output after cancellation/retry, and touch-based organization. Connected-tool tests intercept Gemini/MyMemory with synthetic responses and inspect the locally extracted text and output. Speech tests instrument the browser speech adapter. These results do not assess provider translation quality or a physical speaker.

A single unthrottled local homepage navigation sampled Chromium, Firefox and WebKit while tests were running. In milliseconds, TTFB / DOMContentLoaded / first contentful paint were 59 / 823 / 348 for Chromium, 595 / 1843 / 2250 for Firefox and 117 / 1398 / 1354 for WebKit on the final packaged directory. These samples are machine-specific. Field LCP, INP, CLS and real-user percentiles were not measured.

A controlled Chromium two-tab test used actual WebRTC data channels with local signaling. The protocol also rejects invalid sizes, incomplete transfers, and malformed messages. Three received files, including a 35,000-byte multipacket file and an empty file, matched the original bytes and order. The sender received the delivery acknowledgement. A shared whiteboard reproduced the host drawing, forwarded guest strokes and clear, exported an 800 × 500 PNG, and released the connection on reset. Public signaling infrastructure was not exercised.

The final directory passed search, category selection, keyboard navigation, starring, file rejection and route launch on all three browser engines at the tested widths.

The viewport tests run desktop browser engines at mobile dimensions. No Android device was attached over ADB and physical iOS Safari was not exercised. Camera-free scan, touch controls and downloaded bytes were exercised in Playwright.

## Reproduce

1. Install the npm lockfile and the Playwright browsers with `npm ci` and `npx playwright install chromium firefox webkit`.
2. Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:regressions`, `npm run test:edit-pdf`, `npm run test:markdown` and `npm run build`.
3. Generate synthetic inputs with `node tests/browser/fixtures.mjs`. The generator writes 11 files including an encrypted PDF, a 500-page PDF, a scan, invalid inputs, a form and embedded Indic text under .audit/fixtures.
4. Start production with `npm run start -- --hostname 127.0.0.1 --port 3191`. Set `PDFKIT_TEST_URL=http://127.0.0.1:3191` and `PDFKIT_PRODUCTION=1` for public Playwright checks. Run `npm run test:browser -- --workers=1`. Run `npx tsx scripts/verify-route-layouts.mts` for the catalog layout sweep.
5. Unset both test environment variables and run `npm run test:browser -- tests/browser/engines.spec.mjs --workers=1` for the development-only engine harness. Set `PDFKIT_TEST_URL` to the production URL again and run `node tests/verify-directory.mjs` and `node tests/verify-local-peers.mjs` for directory and two-tab checks. Run `node --import tsx tests/verify-whiteboard.mjs`, `node --import tsx tests/verify-peer-transfer.mjs` and `node --import tsx tests/verify-ocr-cancellation.cjs` for protocol and cancellation regressions.
