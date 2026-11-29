# EditMyPDF complete website rebuild prompt

Use this prompt with an implementation agent working in `C:\Users\Praveen\pdfkit`.

## Objective

Finish the existing EditMyPDF website end to end. Redesign every public section and every tool's actual working interface. Audit the functionality, repair defects, and verify the exported documents. The PDF editor is the highest priority. The entire product must be usable on laptops, tablets, and phones.

Inspect https://ihatepdf.cv for visual inspiration, including its spacing, hierarchy, navigation, and tool discovery. Create an original EditMyPDF design with a coherent visual system. Preserve useful existing work and public URLs. Work directly in the existing Next.js, React, TypeScript, pdf-lib, and PDF.js application. Read repository instructions before editing.

A changed header, shared wrapper, upload panel, or successful page load does not establish completion. Open every tool through its normal UI, supply a representative input, use its controls, produce an output, reopen that output, and verify the result. Continue through the complete scope below.

## Evidence available at handoff

These findings come from source inspection and earlier test runs. Reproduce them against the current working tree before treating them as current test results.

- The catalog contains 61 entries across 57 distinct route paths. Four entries are query-string workflow presets. Generate the inventory from `lib/tools-data.ts` and compare it against the actual routes. Include public pages outside the tool catalog.
- The earlier general engine suite passed 42/42 assertions. This covers representative engine operations and several structural checks. It does not establish that 42 tools work end to end.
- The latest recorded editor suite passed 88/89 assertions. The LaTeX fixture exported a PDF whose replacement text was missing. Investigate the serialization and font/content handling in `lib/pdf/edit-pdf/save.ts`. An experiment disabling bundled font subsetting did not fix it and was reverted. Preserve the failing assertion.
- The earlier markdown coverage and negotiation suite passed. Final production build verification and complete browser runtime checks remain outstanding.
- `app/pdf-to-pdfa/page.tsx` contains an unavailable notice with no conversion operation.
- `app/translate-pdf/page.tsx` only extracts source text. It has no translation engine.
- `lib/pdf/pdf-to-word.ts` accepts `mode: fidelity | flow` but does not use it to change conversion behavior. It exports reconstructed text paragraphs and does not reproduce complete page layouts.
- `lib/pdf/powerpoint-to-pdf.ts` extracts slide XML text, draws it on fixed-size pages, and stops adding strings when space runs out. Images, charts, original layouts, long-text overflow, and non-Latin text need attention.
- PDF-to-PowerPoint currently exports editable text with layout limitations. A recent bundler change handles optional Node imports. Its actual browser output still needs verification.
- `app/sign-pdf/page.tsx` accepts a signature image and a zero-based page number. It exposes no visual placement or resize interface. It also renders upload errors only after a file has been accepted, which can hide initial read failures.
- `app/pdf-forms/page.tsx` renders all detected fields as text inputs, including field types that need checkbox, radio, or selection controls. Initial file-read errors can also be hidden by its upload-state branch.
- `app/crop-pdf/page.tsx` exposes numeric margins and page selection without a visual crop preview. Users cannot inspect the proposed crop before export.
- Editor Find and Replace uses `blocksBySrc`, the loaded text-block collection. Verify replacement on pages that have never been scrolled into view and load/index all required pages before reporting document-wide results.
- `components/tools/ToolPageLayout.tsx` provides a shared shell, but the children still implement independent working screens. Every child workflow requires review and redesign.
- Recent fixes touched metadata/privacy dictionary keys, flattening, buffer copying, OCR block extraction, rotated redaction coordinates, page-range validation, repair byte handling, editor rotation, and export behavior. Run regression checks for each instead of assuming the fixes are sufficient.
- One desktop editor sample was opened, edited, and downloaded. A 390 px viewport was inspected. Physical mobile-device compatibility and the complete interaction matrix remain unverified.

Treat the existing `TOOL-AUDIT.md` as a preliminary inventory. Replace generic entries with evidence. Treat `tests/BrowserToolSmoke.tsx` as an unfinished harness that requires integration and execution.

## Required audit before and during implementation

Create a living matrix with one row per catalog entry and additional rows for other public routes. Record route, source files, engine, accepted inputs, offered controls, expected output, dependency requirements, desktop status, mobile status, output-validation evidence, known limitation, and next action.

Use explicit statuses such as untested, reproduced failure, partial implementation, dependency blocked, and verified for named fixtures. Separate observed failures from code-review risks. Record the command, fixture, browser, and viewport behind each verification. Never derive a working-tool count from assertion counts, import presence, HTTP 200 responses, or successful compilation.

Prioritize data loss, corrupted exports, security-tool correctness, and editor failures first. Then fix conversion fidelity, unusable controls, mobile interaction, and visual consistency. Implement a real solution for missing advertised capabilities where technically feasible. If a required service or engine cannot be integrated with available credentials and infrastructure, record the exact dependency and leave the feature visibly unavailable. A notice does not count as implementing translation or PDF/A.

## Complete site design scope

Inspect and redesign the global header, desktop navigation, mobile menu, search dialog, category navigation, theme controls, footer, and keyboard focus states. Keep one consistent type scale, color system, spacing scale, border style, icon treatment, and control height across the product. Build reusable components where their behavior is genuinely shared.

Cover the home hero, initial file selection, active-document banner, tool directory, search results, categories, popular tools, how-it-works content, privacy information, FAQs, and footer. Remove redundant blocks that make the main task harder to find. Search must find tools by ordinary task language and show a useful empty state.

Cover `/recent`, `/starred`, `/about`, `/contact`, `/faq`, `/how-it-works`, `/security`, `/accessibility`, `/privacy-policy`, `/cookie-policy`, `/terms`, `/disclaimer`, `/offline`, not-found behavior, and application error/loading boundaries. Verify each actual link and action. Clearly explain local document/history retention and provide working clearing controls. Contact submission must have a real delivery path or an accurately labeled contact method. Do not fabricate compliance, privacy, security, availability, or support claims.

Keep tool instructions, limitations, FAQs, related tools, metadata, and markdown endpoints consistent with the implemented functionality. Place long help content below or outside the active workspace so it does not compete with the document.

## Working-screen system

Every applicable tool must support the full state sequence: empty, drag-over, reading/validating, password request, ready, configuring, previewing, processing, success, recoverable failure, retry, and reset. Render errors in every relevant state, including failures before a file has been accepted. Preserve the input and settings after recoverable failures.

Use a compact tool title and short purpose statement. After upload, show file name, page count, size, and change-file action. Put the document or page grid in the main area with an appropriate settings panel. Show one clear primary action with a specific label such as Merge PDFs or Download edited PDF. Explain unavailable actions next to the relevant setting.

Desktop document workspaces should have a useful canvas, optional page rail, and contextual settings panel. Simpler text tools can use source/result panes. Business tools need a form and document preview. Select the layout according to the task.

On phones, fit the document by default, provide a compact page picker, use a labeled scrollable tool row, and move settings into an accessible sheet or collapsible section. Keep the main action reachable without covering content. Respect safe-area insets and the virtual keyboard. Support touch dragging and offer move-up/down buttons for ordering. Use human page numbers beginning at 1 throughout the UI.

Show actual progress when the engine exposes it and an honest indeterminate state otherwise. Allow cancellation for lengthy jobs, release workers/resources, and prevent canceled or older jobs from overwriting newer results. Prevent duplicate submissions. Restore the last usable state after errors.

Success views must show the actual output filename, format, size, and relevant page/quality details. Offer download, preview where supported, edit settings again, and start another file. Verify that repeated downloads work and that previews match exported content.

## Per-tool working layouts and functional acceptance

The following matrix covers the 57 route paths. The four workflow preset entries are additional catalog entries with their own acceptance checks.

| Tool route | Required working interface and output checks |
| --- | --- |
| `/merge-pdf` | File cards with page counts and thumbnail previews, add/remove files, drag and button ordering, combined page count. Verify exact output order and encrypted-file recovery. |
| `/split-pdf` | Page thumbnails, range chips, split-all and extract modes, live validation, clear output grouping. Verify selected pages and all ZIP entries. |
| `/organize-pdf` | Selectable thumbnail grid with reorder, rotate, duplicate, and remove. Undo changes and show final order. Verify content and rotation after export. |
| `/rotate-pdf` | Visible clockwise/counterclockwise controls, selection and apply-to-all. Preview rotation and verify 90/180/270-degree results. |
| `/extract-pdf-pages` | Page selection grid synchronized with range input, selected count, combined-PDF or ZIP choice. Verify page order and filenames. |
| `/remove-pdf-pages` | Selected pages visibly marked for removal, remaining count, undo, prevent an empty output. Verify removed pages are absent. |
| `/compress-pdf` | Quality presets with concrete tradeoffs, preview comparison where feasible, before/after sizes and actual reduction. Handle larger outputs honestly and disclose rasterization losses. |
| `/pdf-to-images` | Format, page selection, resolution and quality controls, thumbnail results, single download and ZIP. Verify dimensions, page rotation, and image readability. |
| `/images-to-pdf` | Image ordering, rotation, page size, margins and contain/cover previews. Test supported image formats and preserve aspect ratio. |
| `/excel-to-pdf` | Sheet selection, orientation, paper size, scaling, header repetition and page-break preview. Verify multiple sheets, wide tables, numbers, dates and wrapped cells. |
| `/csv-to-pdf` | Data preview, delimiter/header detection, column sizing and page orientation. Verify quoted delimiters, Unicode, long cells and multipage tables. |
| `/markdown-to-pdf` | Source editor and rendered preview with typography and paper settings. Verify headings, lists, tables, code blocks, links and pagination. |
| `/html-to-pdf` | Source or file input, safe preview, page settings and accurate supported-content guidance. Verify images, styling and page breaks within the advertised scope. |
| `/word-to-pdf` | Document preview, page settings and fidelity guidance. Verify paragraphs, tables, lists, images, page breaks, Unicode and long documents. |
| `/pdf-to-word` | Source preview and meaningful conversion modes. Remove inert controls or implement them. Verify text order, paragraph boundaries, tables and images according to the selected mode. |
| `/ebook-to-pdf` | Metadata, chapter selection/order, typography and pagination preview. Verify chapter boundaries, supported images and long chapters. |
| `/pdf-to-epub` | Title/author settings, reading-order and chapter preview. Validate EPUB archive structure, navigation, text and supported images in a reader. |
| `/pdf-to-excel` | Table/page selection and editable extraction preview. Verify cell alignment, columns, merged-cell behavior, numeric values and multipage tables. |
| `/pdf-to-text` | Page selection, readable text preview, copy/download, empty-text guidance for scans. Verify Unicode and reading order. |
| `/pdf-to-markdown` | Page selection, source/result view, copy/download. Verify headings, lists, tables and explicit extraction limits. |
| `/pdf-to-html` | Safe rendered/source preview, page selection and export packaging. Verify reading order and included assets within the supported mode. |
| `/pdf-to-powerpoint` | Preview slides and expose meaningful fidelity versus editable-content choices only when implemented. Verify slide sizing, mixed page sizes, overflow, image support and PowerPoint opening. |
| `/powerpoint-to-pdf` | Slide thumbnails, slide selection, original sizing and output preview. Resolve silent text truncation and verify images, charts, Unicode and text wrapping for the supported mode. |
| `/pdf-to-pdfa` | Implement an actual archival conversion path, supported conformance profile and validator results. A renamed or re-saved PDF must never be reported as validated PDF/A. |
| `/pdf-to-grayscale` | Before/after preview and resolution controls where rasterized. Verify gray pixel output, page size and any loss of searchable text or interactivity. |
| `/invert-pdf` | Original/output preview, supported color-mode choices, page selection and quality controls. Verify colors and output orientation. |
| `/ocr-pdf` | Language, page range, quality and text/searchable-PDF choices. Separate engine download from recognition progress. Show text review and confidence where available. Verify actual searchable text, including supported non-Latin languages. |
| `/scan-to-pdf` | Camera and image-upload paths, permission recovery, capture gallery, crop/rotate/reorder and page preview. Test permission denial and verify multipage output. |
| `/repair-pdf` | File diagnostics, recovery progress and clear recovered/lost-content report. Verify output reopening and avoid reporting complete recovery for partial results. |
| `/add-page-numbers` | Live page preview, position/alignment, format, starting number and skip/selection controls. Verify numbering on mixed-size and rotated pages. |
| `/headers-footers` | Six visible placement slots with text/page/date tokens, margin and font controls. Verify preview/export alignment and collision handling. |
| `/watermark-pdf` | Live text watermark placement, opacity, angle, font size and page range. Verify visibility, centering and rotation across page sizes. |
| `/add-text-to-pdf` | Click/tap placement with movable text boxes, font/color/size controls and page selection. Verify Unicode, wrapping and exported position. |
| `/edit-pdf` | Implement the editor requirements in the next section and verify every toolbar/property control through the UI. |
| `/crop-pdf` | Draggable crop rectangle, numeric margins with units, aspect options and selected/all-page application. Preview mixed-size pages and verify CropBox/rotation handling. Explain that cropping can retain hidden content. |
| `/resize-pdf` | Original/target dimensions, presets/custom dimensions, orientation and proportional fit preview. Verify mixed sizes, rotated sources and invalid inputs. |
| `/protect-pdf` | Password/reveal/confirmation controls and supported permissions. Verify encrypted output opens with the correct password and rejects a wrong one. Avoid unsupported security claims. |
| `/unlock-pdf` | Clear password request and retry flow, input-encryption status and decrypt action. Verify the downloaded file opens without a password. |
| `/pdf-metadata-editor` | Editable metadata fields and clear-fields action with before/after inspection. Verify XMP, dates and supported document-info fields. |
| `/pdf-page-counter` | Immediate page count, size and dimension report, mixed-size summary and report download. Verify actual encryption status and rotated orientation. |
| `/compare-pdfs` | Two document slots, page pairing, readable differences, synchronized previews where supported and mobile switching between documents. State whether comparison is textual or visual. Verify both changed and identical examples. |
| `/flatten-pdf` | Explain form/annotation choices, preview and a report of changes. Preserve visible appearance and verify the exported form/annotation state. |
| `/redact-pdf` | Visual region selection plus search matches, review before applying, clear irreversible-action wording and final output verification. Remove sensitive text/content rather than merely covering it. Test rotated/cropped pages and overlapping regions. |
| `/privacy-scan` | Findings grouped by data type with per-finding actions and before/after report. Verify attachments, scripts, annotations and metadata, including unreachable serialized objects. Avoid claiming total sanitization from catalog-key deletion alone. |
| `/fingerprint-pdf` | Recipient list, fingerprint settings, batch preview, generation progress and ZIP/verification report. Verify recipient-to-file mapping and describe the actual robustness limits. |
| `/sign-pdf` | Draw/type/upload signature, page thumbnails and visual move/resize placement, human page numbers and output preview. Describe it as a visual signature unless cryptographic signing is implemented. |
| `/pdf-forms` | Document preview with field navigation and matching controls for text, checkbox, radio, dropdown and list fields. Preserve existing values and read-only flags. Verify saved appearances and interactive field behavior. |
| `/create-pdf` | Rich text editor, page setup, pagination preview and export. Verify supported formatting, images, tables and long content. |
| `/latex-resume` | Structured resume form with reorderable sections, template/page preview and export. Clarify the implementation if it is template generation without a LaTeX compiler. Verify pagination and Unicode. |
| `/gst-invoice` | Seller/buyer details, editable line items, explicit discounts/tax treatment, live totals and invoice preview. Use mobile item cards and validate arithmetic, rounding, saved profiles and multipage output. |
| `/pos-billing` | Product/cart interface, quantity and discount controls, payment/change calculation and receipt preview. Verify persistence, totals and printable receipt sizing. |
| `/p2p-share` | Send/receive modes, connection code/QR, peer identity confirmation, actual transfer progress, cancel/disconnect and completion state. Verify two browser sessions, integrity and reconnection failures. |
| `/whiteboard` | Drawing canvas, selection/text/drawing controls, undo/redo, export and clear connection state. Verify touch drawing, two-peer synchronization and disconnected use where supported. |
| `/chat-with-pdf` | Document pane, chat pane, key setup, explicit data-transmission notice, citations/page navigation and retry/cancel. Verify credential errors, grounding and empty/scanned inputs. |
| `/ai-summarizer` | Document/page selection, length/style controls, inspectable summary with page references and copy/download. Verify actual provider calls, errors and long-document handling. |
| `/translate-pdf` | Implement source/target language selection, translation progress and side-by-side source/translated text. Define text versus layout-preserving export accurately. Verify real language transformation and unsupported-language handling. |
| `/workflows` | Ordered configurable steps, compatible-input validation, file queue, per-step progress, error recovery and final output preview/download. Verify every preset through chained execution. |

Verify all four catalog presets separately: `?preset=merge-compress`, `?preset=compress-protect`, `?preset=rotate-numbers`, and `?preset=flatten-sanitize`. Confirm URL preselection, editable settings, step order, intermediate byte handling, failures, and the final output.

## PDF editor priority requirements

Use the full working viewport efficiently. On desktop, provide a collapsible page rail, central document, contextual properties and compact toolbar. On mobile, provide fit-to-width, page navigation, touch-friendly tools, and a settings sheet that leaves the document accessible.

Verify existing-text selection/editing, added text, font family/size/style/color, multiline wrapping, image insertion and resizing, signatures, highlight, underline, strikeout, freehand drawing, whiteout, supported shapes, links, and form controls. Every exposed control must change the preview and export consistently. Clearly explain whiteout and secure redaction behavior.

Implement reliable selection, move, resize, delete, undo and redo. Verify that keyboard shortcuts work without intercepting ordinary typing. Retain edits when switching pages/tools, zooming, rotating and resizing the window. Preserve unrelated source content and existing form values.

Make coordinate transforms correct for page rotation, CropBox offsets, zoom, device-pixel ratio and touch input. Test 0/90/180/270-degree sources and user-added rotations. Prevent concurrent PDF.js renders on the same canvas and clean up render tasks and object URLs.

Support insert/delete/duplicate/reorder pages with undo, blank pages and mixed dimensions. Find and Replace must search the advertised scope, including unrendered pages, with cancellation/progress for large files and accurate match counts.

Fix the recorded LaTeX export failure and test Word/Google Docs-style files, embedded/subset fonts, scanned pages, 100-page documents, Indic text and rotated pages. Handle unavailable glyphs visibly and preserve supported text. Reopen exports with a separate parser/viewer and inspect rendering and extracted text.

Handle password-protected files through successful decryption before editing/export. Preserve state on wrong passwords and export failure. Prevent double exports, stale asynchronous updates and accidental navigation loss. Make draft retention explicit and provide working discard/clear behavior.

## Reliability, accessibility and performance

Validate file content as well as extensions. Handle empty, malformed, encrypted, scanned, very large and mixed-size inputs. Share consistent page-range validation. Place actionable errors beside the failing input, with a retry or alternate action.

Release PDF documents, workers, canvases and object URLs. Copy buffers when a worker can transfer ownership. Render large page lists progressively and keep the main thread responsive. Validate cancellation and reset during processing, repeated runs, rapid file replacement and route changes.

Use semantic labels, associated error messages, visible focus, logical tab order, accessible dialogs/sheets and screen-reader progress announcements. Provide touch targets around 44 px and input text large enough for comfortable mobile use. Ensure sufficient contrast in both themes. Provide keyboard alternatives to dragging and preserve browser zoom.

Test at 360, 390, 768, 1366 and 1440 px widths. There must be no accidental document-level horizontal overflow. Intentional canvas/table scrolling must be contained and discoverable. Check virtual-keyboard behavior, portrait/landscape changes, sticky controls and safe-area spacing. Exercise available Chromium, Firefox and WebKit/Safari paths and state clearly which real devices were tested.

## Execution and completion requirements

1. Inspect the current diff and preserve working user changes. Establish baseline test/build results and capture representative existing screens.
2. Produce the route/feature matrix and reproduce high-impact defects. Audit every exposed control and advertised capability, including toolbar menus and result actions.
3. Establish the design system and working-screen components. Complete the PDF editor first, then implement each tool group and remaining site sections.
4. Add focused regression tests for concrete failures. Integrate the browser smoke harness safely so it is reproducible without exposing a production test runner.
5. Run `npm test`, `npm run test:edit-pdf`, `npm run test:markdown`, TypeScript validation, linting using a command compatible with the installed Next version, and `npm run build`. Verify the production server too. Do not run dev and production builds against the same `.next` directory concurrently.
6. Run end-to-end UI workflows and validate outputs. Capture empty, loaded, configured, result and error states at desktop and mobile widths for each tool family, with route-specific checks for every tool.
7. Update the audit with actual results. Report separate counts for catalog entries, distinct routes, verified workflows, partial implementations, failures and dependency blocks. Include fixture limitations and exact outstanding issues.
8. Deliver working source changes, a runnable local preview, screenshots of completed desktop/mobile workspaces, reproducible tests and the final audit. Verify that the preview responds before sharing its URL.

Do not stop after a plan, shared CSS changes, an upload screen, or a subset of tools. Continue through the full implementation and verification scope. If an external dependency prevents a capability from being completed, finish independent work, document the precise blocker and the remaining implementation, and report the overall completion status honestly. Do not weaken tests or replace functionality with notices to raise the completion count.
