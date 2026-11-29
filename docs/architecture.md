# Architecture

The root project uses the npm lockfile and Next.js App Router. Tool page modules own task-specific state and local file handles. Layout modules supply canonical URLs, metadata and structured data. The Markdown API and sitemap use the same tool catalog. No PDF upload backend was added.

## Discovery and workspaces

The registry in `lib/tools-data.ts` joins tool descriptions and routes to runtime metadata in `lib/tool-runtime.ts`. Header, directory, global search, footer and related links read the catalog. The shared tool layout surrounds each route’s controls. DropZone validates incoming files before invoking the route’s file handler. The organizer pages its thumbnail grid; merge and organize dispatch cancellable worker jobs. OCR cancellation stops recognition and cleans up the worker. Raster compression uses one PDF.js document and canvas during a pass, with cancellation between operations. Other tools retain their specialized controls.

## Processing choices

| Dependency or browser API | Purpose and boundary |
| --- | --- |
| PDF.js (Apache-2.0) | Parse the document, render canvases, extract text. The worker is served by the site. |
| pdf-lib (MIT) | Copy and transform pages, create text and graphics, edit metadata and forms. |
| @pdfsmaller encryption packages | Existing browser protection and authorized decryption. Modern encryption requires browser crypto support. |
| Tesseract.js (Apache-2.0) | Local image recognition. Initial OCR engine and language downloads require connectivity. |
| JSZip (MIT option) | Package separate results as ZIP files. |
| SheetJS CE, Mammoth, docx, PptxGenJS | Read and generate Office structures. Conversion fidelity depends on PDF text and supported document features. |
| Workers | PDF.js parsing, OCR, merge, organize and extractive summary. Some existing conversion and manipulation runs on the main thread. |
| IndexedDB | Cross-tool active document and local business records. Browser settings can clear site data. |

MuPDF WASM was not necessary for the implemented operations. Its AGPL/commercial licensing would require a separate distribution decision. A second qpdf WASM engine would increase the payload and duplicate the current encryption implementation. The current browser pipeline does not provide Office layout parity or PDF/A conformance certification. [MuPDF licensing](https://mupdf.com/releases) and [qpdf scope](https://qpdf.readthedocs.io/en/stable/overview.html). No remote conversion service was introduced.

## Privacy boundaries

Core transforms consume File/Uint8Array inputs and return downloadable blobs. Local summaries rank sentences in a dedicated worker and retain their original order. The existing optional Gemini path can send extracted text after the user selects it. Translation, speech and peer sharing have distinct network behavior. File-sharing uses bounded chunks, validates declared lengths, and waits for a receiver acknowledgement. Microsoft Clarity and Vercel Analytics integrations remain configured, with application content marked for masking. [Microsoft Clarity masking](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking). Service-worker routing is same-origin, excludes query strings and loads the PDF worker on demand. A service-worker cache entry is separate from the active document stored in IndexedDB.

## Release and verification

Use the scripts in package.json with npm. Production routes are statically generated where possible. The internal browser-engine harness is development-only; test production downloads through the public workspaces. See testing-report.md for the current run and known-limitations.md for release constraints.
