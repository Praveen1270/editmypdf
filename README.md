# EditMyPDF — Privacy-First Browser-Based PDF Tools Suite

<a href="https://findly.tools/editmypdf?utm_source=editmypdf" target="_blank" rel="noopener noreferrer">
  <img src="https://findly.tools/badges/findly-tools-badge-light.svg" alt="Featured on Findly.tools" width="175" height="55" />
</a>
<a href="https://www.tinyshelf.co/?ref=editmypdf.co.in" title="Featured on TinyShelf" target="_blank" rel="noopener noreferrer">
  <img src="https://www.tinyshelf.co/badge/tinyshelf-badge-dark-f4d1216a.svg" alt="Featured on TinyShelf" width="216" height="64" />
</a>

**EditMyPDF** has 73 primary tools and 84 catalog entries across 80 tool paths. The directory includes workflow shortcuts and specialized utilities. [Tool coverage](docs/tool-coverage.md).

## Document processing

Core PDF operations run on the device. Optional translation, AI, speech and peer sharing have separate network requirements. The browser can store an active document and local business records. The architecture report describes these boundaries and the existing analytics integrations. [Architecture](docs/architecture.md).

## Interface languages

The interface uses a previously saved language preference or the visitor's first supported browser language. Shared translations live in `lib/i18n/core.json`, with additional catalogs in `lib/i18n/catalogs`. The app falls back to English for unsupported languages and unlisted copy. Arabic and Urdu use right-to-left layout.

To generate additional tool and page translations, set `GOOGLE_TRANSLATION_API_KEY` for a project with Cloud Translation Basic enabled, then run `npm run i18n:build` before deploying. Run `npm run i18n:build -- es` to generate a single locale, or pass `--list` to inspect the source copy without contacting a service. Review generated catalogs before deploying. Only app source strings are sent during generation. The runtime loads the resulting JSON alongside the site assets.

## Selected PDF tools

| Tool | Route | Capabilities |
|------|-------|--------------|
| **★ Edit PDF** *(Flagship visual editor)* | `/edit-pdf` | Visual PDF editor with text overlays and font matching, whiteout, sign, highlight, images, links, shapes and form fields. |
| **1. Merge PDF** | `/merge-pdf` | Combine multiple PDF files into one with custom page order and reordering controls. |
| **2. Split PDF** | `/split-pdf` | Extract custom page ranges (`1-3, 5`), extract to a single PDF, or split all pages into a ZIP archive. |
| **3. Organize PDF Pages** | `/organize-pdf` | Visual thumbnail grid to reorder, duplicate, delete, and rotate individual pages. |
| **4. Rotate PDF** | `/rotate-pdf` | Permanently rotate individual or all pages (90°, 180°, 270°) with live thumbnail previews. |
| **5. Extract PDF Pages** | `/extract-pdf-pages` | Select specific pages visually or via ranges and export as a single PDF or multi-file ZIP. |
| **6. Compress PDF** | `/compress-pdf` | Reduce PDF size with 3 presets (Low, Recommended, High) and honest byte reduction reporting. |
| **7. PDF to Images** | `/pdf-to-images` | Convert PDF pages into PNG or JPG with selectable resolution (72 to 150 DPI) and ZIP export. |
| **8. Images to PDF** | `/images-to-pdf` | Convert JPG, PNG, and WebP images to standardized PDF (A4, Letter, Fit-to-image) with margins. |
| **9. PDF to Text** | `/pdf-to-text` | Extract digital text content streams with word and character statistics; copy or export `.txt`. |
| **10. PDF to Grayscale** | `/pdf-to-grayscale` | Convert color documents to monochrome grayscale via luminance filtering (`0.299R + 0.587G + 0.114B`). |
| **11. Add Page Numbers** | `/add-page-numbers` | Add page numbering with customizable placement (top/bottom, left/center/right), templates, and cover skip. |
| **12. Watermark PDF** | `/watermark-pdf` | Apply custom text watermarks with opacity, rotation, color, and presets (diagonal, center, footer). |
| **13. Add Text to PDF** | `/add-text-to-pdf` | Place text notes, headers, footers, or annotations on all or specific pages with coordinate controls. |
| **14. Crop PDF** | `/crop-pdf` | Trim margins via point inputs (Top, Bottom, Left, Right) adjusting compliant ISO 32000 `CropBox` boundaries. |
| **15. Resize PDF Pages** | `/resize-pdf` | Change page dimensions to A4, US Letter, US Legal, A3, or custom dimensions with proportional scaling. |
| **16. Protect PDF** | `/protect-pdf` | Encrypt PDF files locally using industry-standard **AES-256** (PDF 2.0 / ISO 32000-2). |
| **17. Unlock PDF** | `/unlock-pdf` | Remove supported password protection and export decrypted PDF without cloud transmission. |
| **18. PDF Metadata Editor** | `/pdf-metadata-editor` | View and edit Title, Author, Subject, Keywords, Creator, Producer. Strip all metadata to sanitize. |
| **19. PDF Page Counter** | `/pdf-page-counter` | Inspect page count, dimensions (points, mm, inches), format detection, and export plain-text audit report. |
| **20. Compare PDFs** | `/compare-pdfs` | Side-by-side comparison of two PDFs; computes line-by-line diff, added/removed counts, and page metrics. |

---

## Informational & Legal Pages

- **Privacy Policy**: `/privacy-policy` (Client-side execution, memory lifecycle, GDPR/CCPA disclosures)
- **Terms of Service**: `/terms` (Acceptable use, ownership, liability boundaries)
- **Contact & Support**: `/contact` (Troubleshooting guidance, client-side FAQ, and GitHub issue tracker)
- **Output Disclaimer**: `/disclaimer` (PDF version variability, OCR requirements, verification advisory)
- **Cookie & Storage Policy**: `/cookie-policy` (Zero tracking cookies, volatile RAM disclosures)
- **FAQ**: `/faq` (Searchable accordion covering privacy, limits, encryption, compatibility)
- **How It Works**: `/how-it-works` (Architecture breakdown and DevTools verification instructions)
- **Security Architecture**: `/security` (PDF protection, password handling and dependency governance)
- **Accessibility Statement**: `/accessibility` (accessibility information and keyboard navigation)
- **Dynamic XML Sitemap & Robots**: `/sitemap.xml`, `/robots.txt`

---

## Technology Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS (Apple-minimalist design aesthetic)
- **PDF Engines**:
  - `pdf-lib`: Document generation, page manipulation, stream assembly, CropBox adjustments
  - `pdfjs-dist`: Client-side rendering, text content parsing, thumbnail generation with self-hosted worker
  - `@pdfsmaller/pdf-encrypt` & `@pdfsmaller/pdf-decrypt`: Web Crypto API-powered AES-256 encryption & decryption
  - `jszip`: In-browser ZIP bundling for multi-file exports
- **Icons**: `lucide-react`

---

## Development & Testing

```bash
# Install dependencies
npm install

# Run automated PDF engine test suite (42/42 tests)
npm test

# Generate + verify the /edit-pdf editor matrix (84/84 checks:
# Word, Docs, LaTeX, InDesign, scanned, rotated, 100-page, Telugu/Hindi)
npm run test:edit-pdf

# Build production application (40 pre-rendered static routes)
npm run build

# Start local server
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
