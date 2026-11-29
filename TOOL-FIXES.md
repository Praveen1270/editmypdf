# Tool fixes and verification

Completed 29 November 2026 in the existing EditMyPDF checkout. ihatepdf.cv was used as a read-only reference. No deployment or changes to the reference website were made.

## Corrected behavior

- Page resizing, N-up, mirroring, signatures, numbering, Bates stamps, watermarks and text additions use visible CropBox coordinates and page rotation. Blank-page embedding is supported. Invalid dimensions and selected page indexes are rejected.
- HTML, Markdown, Word-derived HTML, plain text, invoices and receipts no longer intentionally truncate long table cells, long words or long lists. Tables paginate and repeat headers; inline emphasis stays on the same line. Embedded PNG/JPEG images are retained by the HTML renderer.
- Large invoices and thermal receipts retain all items and totals across pages. Discounts cannot produce negative taxable POS totals. Invoice tax calculation uses the same effective state codes as the displayed tax classification.
- Text export uses local font fallbacks. Static Noto instances and explicit fontkit glyph advances/offsets preserve Hindi/Telugu shaping. The PDF marked-content ActualText retains the original text. Unicode form fields receive shaped appearance streams; unknown fields and invalid selections produce errors instead of silent success.
- Translation processes every UTF-8 chunk, rejects service quotas/failures, and exports wrapped, paginated text. It no longer assumes auto-detected English or substitutes untranslated text after an API error. MyMemory/Gemini transmission is described in the tool.
- Summaries include the entire document through section summarization. Chat rejects oversized context rather than silently dropping the tail. SSE final frames without a newline, API error frames, output-length limits and cancellation are handled. Audio transcription references the same current Gemini model family as chat.
- Read-aloud playback uses bounded utterances, skips blank pages, removes voice listeners, and cancels stale playback. File-based audio transcription and microphone recognition retain explicit service limitations.
- Redaction matches phrases across PDF text items, validates rectangles, reconstructs affected pages from pixels, and checks the output. Output-verification failures propagate. Empty custom PII regex matches cannot loop forever.
- EPUB manifests use XML parsing and the declared spine order; attribute ordering, single quotes, relative chapter paths and embedded PNG/JPEG resources are supported. Missing chapters fail explicitly.
- PDF-to-Excel honors combined-sheet mode. PDF-to-PowerPoint fits mixed aspect ratios into the deck, uses rotated/cropped text coordinates, honors notes, and renders scanned pages instead of generating blank slides. PDF-to-HTML uses viewport coordinates and can include page imagery.
- PDF-to-images opens the document once, reports actual output dimensions, frees canvases, supports cancellation and cleans partial object URLs after failures.
- TIFF export validates pixel buffers and supports lossless, scanline-bounded PackBits plus uncompressed output. The interface offers up to 600 DPI. Large raster allocations are rejected with a lower-resolution remedy.
- PDF.js loading can retry a failed import. Conversion, OCR, AI extraction and redaction paths release document/worker resources on failure. Mutating PDF engines reject encrypted inputs rather than ignoring encryption and risking invalid output.
- ZIP duplicate-name allocation avoids collisions with both original and generated names.
- Archival preparation fixes the catalog Names-dictionary lookup, uses uncompressed XMP, and supplies a sampled sRGB matrix/TRC profile. It explicitly does not certify PDF/A compliance using structural flags alone. The profile construction follows the [ICC sRGB encoding guidance](https://registry.color.org/rgb-registry/srgb) and [ICC v2 profile guidance](https://www.color.org/v2profiles/).

## Verification

| Check | Result |
| --- | --- |
| Production build | Passed; 99 generated pages |
| Catalog source inventory | 84 entries, 73 main tools, 80 distinct tool routes; no missing source pages |
| Production HTTP smoke checks | All 80 tool routes returned 200 and the application workspace |
| Development-only harness | Returns 404 in production |
| Browser engine and edge-case suite | 85/85 passed, including OCR, redaction, forms, tall tables, large invoices, scanned PPTX, cropped/rotated pixel comparisons and font output |
| General engine suite | 50/50 passed |
| Editor fixture suite | 89/89 passed |
| Focused regression suites | Passed: crop/splits, converters, TIFF, complete translation chunks, SSE errors/final frames, invalid/blank/encrypted inputs, PackBits round-trip, sRGB tag bounds, speech chunks, complete-document summaries |
| Markdown coverage | 91 endpoints and content negotiation passed; four documented non-public/client-only routes skipped |
| TypeScript | Passed during the production build |
| Diff whitespace check | Passed |
| Visual output review | Browser-rendered rich-text/table export inspected; a multilingual text PDF independently rendered with Poppler and inspected after correcting Indic glyph positioning |

## Evidence and repeatability

- tests/BrowserToolSmoke.tsx is available through /tool-test only under npm run dev. Its last exported results are in .audit/browser-tool-results.json.
- tests/verify-tool-fixes.mjs is included in npm run test:regressions.
- Production route results are in .audit/production-route-results.json.
- The per-tool coverage and current capability limits are in TOOL-AUDIT.md and .audit/tool-fix-coverage.json.
- scripts/build-static-fonts.py reproduces the regular Noto font instances from the original bundled OFL variable fonts.

## Remaining verification boundaries

Live Gemini/MyMemory responses, microphone recognition, installed speech voices, camera capture and two-device P2P/whiteboard sessions were not exercised. External-service paths were tested with synthetic responses where applicable; no user API key or personal document was used. These checks do not establish perfect fidelity for arbitrary Office layouts, every writing system, every damaged PDF, or every device.

MOBI/AZW support, neural audio-file export, full PowerPoint/Word layout preservation, TIFF LZW/Deflate/G4 and independently certified PDF/A remain outside the implemented capability set. Unsupported font glyphs now produce a clear error rather than silently turning into question marks or spaces. The reference site’s marketing claims were not treated as proof of output quality.
