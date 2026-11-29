# EditMyPDF tool verification

Updated 29 November 2026. This inventory supersedes earlier counts and results in this file.

The current catalog has 84 entries, 73 main tools, and 80 distinct tool routes. Every catalog route has a source page.

Validation: 85/85 browser engine and edge-case checks, 50/50 general engine checks, 89/89 editor checks, the focused regression suites, and 91 Markdown endpoints passed. Production build and HTTP route outcomes are recorded in TOOL-FIXES.md. These results cover synthetic fixtures and selected output checks, not every possible PDF or device.

| Tool | Route | Verification | Limits |
| --- | --- | --- | --- |
| Merge & Compress | `/workflows?preset=merge-compress` | No direct browser scenario | Representative engine checks do not prove fidelity for every document. |
| Compress & Protect | `/workflows?preset=compress-protect` | No direct browser scenario | Representative engine checks do not prove fidelity for every document. |
| Rotate & Add Numbers | `/workflows?preset=rotate-numbers` | No direct browser scenario | Representative engine checks do not prove fidelity for every document. |
| Flatten & Sanitize | `/workflows?preset=flatten-sanitize` | No direct browser scenario | Representative engine checks do not prove fidelity for every document. |
| Merge PDFs | `/merge-pdf` | merge: PASS | Representative engine checks do not prove fidelity for every document. |
| Split PDF | `/split-pdf` | split: PASS | Representative engine checks do not prove fidelity for every document. |
| Organize Pages | `/organize-pdf` | organize: PASS | Representative engine checks do not prove fidelity for every document. |
| Rotate PDF | `/rotate-pdf` | rotate: PASS | Representative engine checks do not prove fidelity for every document. |
| Extract PDF Pages | `/extract-pdf-pages` | extract: PASS | Representative engine checks do not prove fidelity for every document. |
| Compress PDF | `/compress-pdf` | compress: PASS | Representative engine checks do not prove fidelity for every document. |
| PDF to JPG | `/pdf-to-images` | pdf-to-images: PASS | Representative engine checks do not prove fidelity for every document. |
| Excel to PDF | `/excel-to-pdf` | excel-to-pdf: PASS | Representative engine checks do not prove fidelity for every document. |
| CSV ↔ PDF Converter | `/csv-to-pdf` | csv-to-pdf: PASS | Representative engine checks do not prove fidelity for every document. |
| Markdown to PDF | `/markdown-to-pdf` | markdown-to-pdf: PASS | Representative engine checks do not prove fidelity for every document. |
| HTML to PDF | `/html-to-pdf` | html-to-pdf: PASS | Preserves supported text formatting. Complex layouts, images and unsupported characters may not reproduce faithfully; review the output. |
| Word to PDF | `/word-to-pdf` | word-to-pdf: PASS | Preserves supported text formatting. Complex layouts, images and unsupported characters may not reproduce faithfully; review the output. |
| PDF to Word | `/pdf-to-word` | pdf-to-word: PASS | Representative engine checks do not prove fidelity for every document. |
| eBook to PDF | `/ebook-to-pdf` | ebook-to-pdf: PASS | Preserves supported text formatting. Complex layouts, images and unsupported characters may not reproduce faithfully; review the output. |
| Fingerprint Generator | `/fingerprint-pdf` | fingerprint: PASS | Representative engine checks do not prove fidelity for every document. |
| Create PDF | `/create-pdf` | create-pdf: PASS | Preserves supported text formatting. Complex layouts, images and unsupported characters may not reproduce faithfully; review the output. |
| P2P File Share | `/p2p-share` | No direct browser scenario | Peer-dependent transfer has not been tested with two devices. |
| Collab Whiteboard | `/whiteboard` | No direct browser scenario | Multi-peer collaboration has not been tested with two devices. |
| Chat with PDF (AI) | `/chat-with-pdf` | No direct browser scenario | Streaming transport and cancellation reviewed; synthetic SSE tests passed. Live Gemini calls require a key. |
| AI PDF Summarizer | `/ai-summarizer` | No direct browser scenario | Complete-document chunking and streaming tested with synthetic responses. Live Gemini output untested. |
| PDF to Excel | `/pdf-to-excel` | pdf-to-excel: PASS | Representative engine checks do not prove fidelity for every document. |
| Headers & Footers | `/headers-footers` | headers-footers: PASS | Representative engine checks do not prove fidelity for every document. |
| Images to PDF | `/images-to-pdf` | images-to-pdf: PASS | Representative engine checks do not prove fidelity for every document. |
| Searchable PDF (OCR) | `/ocr-pdf` | ocr: PASS | Recognition runs on your device. The first run downloads the OCR engine and language data; accuracy depends on scan quality. |
| Extract Text | `/pdf-to-text` | pdf-to-text: PASS | Representative engine checks do not prove fidelity for every document. |
| PDF to Grayscale | `/pdf-to-grayscale` | pdf-to-grayscale: PASS | Representative engine checks do not prove fidelity for every document. |
| Add Page Numbers | `/add-page-numbers` | page-numbers: PASS | Representative engine checks do not prove fidelity for every document. |
| Add Watermark | `/watermark-pdf` | watermark: PASS | Representative engine checks do not prove fidelity for every document. |
| Edit PDF & Add Signature | `/edit-pdf` | edit-pdf: PASS | Representative engine checks do not prove fidelity for every document. |
| Add Text to PDF | `/add-text-to-pdf` | add-text: PASS | Representative engine checks do not prove fidelity for every document. |
| Crop & Resize | `/crop-pdf` | crop: PASS | Representative engine checks do not prove fidelity for every document. |
| Resize PDF Pages | `/resize-pdf` | resize: PASS | Representative engine checks do not prove fidelity for every document. |
| Encrypt PDF | `/protect-pdf` | protect: PASS | Representative engine checks do not prove fidelity for every document. |
| Unlock PDF | `/unlock-pdf` | unlock: PASS | Representative engine checks do not prove fidelity for every document. |
| Edit PDF Metadata | `/pdf-metadata-editor` | metadata-editor: PASS | Representative engine checks do not prove fidelity for every document. |
| PDF Page Counter | `/pdf-page-counter` | page-counter: PASS | Representative engine checks do not prove fidelity for every document. |
| Compare PDFs | `/compare-pdfs` | compare: PASS | Representative engine checks do not prove fidelity for every document. |
| Flatten PDF | `/flatten-pdf` | flatten: PASS | Representative engine checks do not prove fidelity for every document. |
| Redact PDF | `/redact-pdf` | redact: PASS | Representative engine checks do not prove fidelity for every document. |
| Privacy Risk Scanner | `/privacy-scan` | privacy-scan: PASS | Representative engine checks do not prove fidelity for every document. |
| Invert PDF Colours | `/invert-pdf` | invert: PASS | Representative engine checks do not prove fidelity for every document. |
| Repair PDF | `/repair-pdf` | repair: PASS | Representative engine checks do not prove fidelity for every document. |
| Scan Document | `/scan-to-pdf` | scan-to-pdf: PASS | Representative engine checks do not prove fidelity for every document. |
| PDF to EPUB | `/pdf-to-epub` | pdf-to-epub: PASS | Representative engine checks do not prove fidelity for every document. |
| PDF to HTML | `/pdf-to-html` | pdf-to-html: PASS | Representative engine checks do not prove fidelity for every document. |
| GST Invoice Generator | `/gst-invoice` | gst-invoice: PASS | Representative engine checks do not prove fidelity for every document. |
| POS Bill Generator | `/pos-billing` | pos-billing: PASS | Representative engine checks do not prove fidelity for every document. |
| Resume Builder | `/latex-resume` | latex-resume: PASS | Representative engine checks do not prove fidelity for every document. |
| Delete PDF Pages | `/remove-pdf-pages` | remove-pages: PASS | Representative engine checks do not prove fidelity for every document. |
| Sign PDF | `/sign-pdf` | sign-pdf: PASS | Representative engine checks do not prove fidelity for every document. |
| PDF to Markdown | `/pdf-to-markdown` | pdf-to-markdown: PASS | Representative engine checks do not prove fidelity for every document. |
| PDF to PowerPoint | `/pdf-to-powerpoint` | pdf-to-powerpoint: PASS | Converts the PDF text layer to editable slides. Images and complex page layouts are not reproduced. |
| PowerPoint to PDF | `/powerpoint-to-pdf` | powerpoint-to-pdf: PASS | Exports slide text. Images, charts, animations and the original slide layout are not preserved. |
| Fill PDF Form | `/pdf-forms` | pdf-forms: PASS | Representative engine checks do not prove fidelity for every document. |
| Translate PDF | `/translate-pdf` | No direct browser scenario | All UTF-8 chunks and service failures tested with synthetic responses. Live MyMemory/Gemini quality untested. |
| PDF to PDF/A | `/pdf-to-pdfa` | pdf-to-pdfa: PASS | Archival output opens in the browser. Independent PDF/A conformance validation remains required. |
| PDF Workflow Builder | `/workflows` | No direct browser scenario | Representative engine checks do not prove fidelity for every document. |
| Alternate & Mix PDF | `/alternate-mix-pdf` | alternate-mix: PASS | Representative engine checks do not prove fidelity for every document. |
| Why Is My PDF So Big? | `/pdf-size-analyzer` | pdf-size-analyzer: PASS | Representative engine checks do not prove fidelity for every document. |
| Split PDF by Text | `/split-pdf-by-text` | split-by-text: PASS | Representative engine checks do not prove fidelity for every document. |
| Split PDF by Bookmarks | `/split-pdf-by-bookmarks` | split-by-bookmarks: PASS | Representative engine checks do not prove fidelity for every document. |
| Split PDF in Half | `/split-pdf-in-half` | split-in-half: PASS | Representative engine checks do not prove fidelity for every document. |
| Split PDF by Size | `/split-pdf-by-size` | split-by-size: PASS | Representative engine checks do not prove fidelity for every document. |
| Flip PDF | `/flip-pdf` | No direct browser scenario | Representative engine checks do not prove fidelity for every document. |
| Multiple Pages Per Sheet | `/multiple-pages-per-sheet` | multiple-pages-per-sheet: PASS | Representative engine checks do not prove fidelity for every document. |
| PDF to ZIP | `/pdf-to-zip` | pdf-to-images: PASS | Archive collision handling corrected; production route smoke check applies. |
| PDF to Handwriting | `/pdf-to-handwriting` | pdf-to-handwriting: PASS | Representative engine checks do not prove fidelity for every document. |
| Thumbmark Maker | `/thumbmark-generator` | No direct browser scenario | Browser canvas generator reviewed; identity/biometric authenticity is not asserted. |
| Text to Handwriting | `/text-to-handwriting` | text-to-handwriting: PASS | Representative engine checks do not prove fidelity for every document. |
| Handwriting to PDF | `/handwriting-to-pdf` | ocr: PASS | Representative engine checks do not prove fidelity for every document. |
| Bates Numbering | `/bates-numbering` | bates-numbering: PASS | Representative engine checks do not prove fidelity for every document. |
| TXT to PDF | `/txt-to-pdf` | txt-to-pdf: PASS | Representative engine checks do not prove fidelity for every document. |
| Audio to PDF | `/audio-to-pdf` | No direct browser scenario | Transcript PDF export uses the verified text engine. Live microphone/audio transcription untested. |
| PDF to TIFF | `/pdf-to-tiff` | pdf-to-tiff: PASS | Representative engine checks do not prove fidelity for every document. |
| Extract Images from PDF | `/extract-images` | extract-images: PASS | Representative engine checks do not prove fidelity for every document. |
| PDF to Audio | `/pdf-to-audio` | No direct browser scenario | Long speech chunking tested; device voice playback requires manual confirmation. |
| Remove Password | `/remove-password` | unlock: PASS | Representative engine checks do not prove fidelity for every document. |
| Auto-Redact PII | `/auto-redact-pii` | auto-redact-pii: PASS | Representative engine checks do not prove fidelity for every document. |
| Redaction Checker | `/redaction-checker` | redaction-checker: PASS | Representative engine checks do not prove fidelity for every document. |
| GST Filing Prep | `/gst-filing-prep` | gst-filing-prep: PASS | Representative engine checks do not prove fidelity for every document. |

Full per-check browser evidence: .audit/browser-tool-results.json. Machine-readable coverage: .audit/tool-fix-coverage.json.
