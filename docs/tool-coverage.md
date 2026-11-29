# Tool coverage

The original and revised catalog each contain 84 entries across 80 paths. These include 73 primary tools, additional utilities and four workflow presets. No route was removed. The new local summary mode shares the existing summarizer URL.

## Implementation totals

There are 84 implemented catalog actions on 80 route paths. The registry describes 69 standard implementations, eight implementations with stated limits, five connection-dependent actions, one local summary with an optional service, and one archival-preparation action. Those categories describe what is implemented. The tests below verify representative outputs. Full PDF/A conversion is unsupported, so it is excluded from claims of successful format conversion.

## Mapping requested tasks to existing workspaces

Reordering is part of Organize. JPG and PNG share the image import and export routes. PDF to Excel provides position-based table extraction. The editor handles text, drawings, shapes, images, highlighting and signatures. Metadata removal is an option in the metadata editor. Full PDF/A certification and arbitrary layout-preserving Office conversion remain unsupported.

## Per-tool verification scope

The table identifies the engine or public workflow used for each catalog entry. The testing report records executed results and browser coverage. Tests of shared engines exercise only the specified capability. Physical-device, live-provider and arbitrary-document fidelity remain outside those results.

| Tool | Route | Check | Scope |
| --- | --- | --- | --- |
| Merge & Compress | `/workflows?preset=merge-compress` | Public preset and parsed output | See the fixture boundary in the testing report. |
| Compress & Protect | `/workflows?preset=compress-protect` | Public preset and parsed output | See the fixture boundary in the testing report. |
| Rotate & Add Numbers | `/workflows?preset=rotate-numbers` | Public preset and parsed output | See the fixture boundary in the testing report. |
| Flatten & Sanitize | `/workflows?preset=flatten-sanitize` | Public preset and parsed output | See the fixture boundary in the testing report. |
| Merge PDFs | `/merge-pdf` | merge engine fixture | See the fixture boundary in the testing report. |
| Split PDF | `/split-pdf` | split engine fixture | See the fixture boundary in the testing report. |
| Organize Pages | `/organize-pdf` | organize engine fixture | See the fixture boundary in the testing report. |
| Rotate PDF | `/rotate-pdf` | rotate engine fixture | See the fixture boundary in the testing report. |
| Extract PDF Pages | `/extract-pdf-pages` | extract engine fixture | See the fixture boundary in the testing report. |
| Compress PDF | `/compress-pdf` | compress engine fixture | Lossless structural reduction or lossy raster output. May return the smaller original. |
| PDF to JPG | `/pdf-to-images` | pdf-to-images engine fixture | See the fixture boundary in the testing report. |
| Excel to PDF | `/excel-to-pdf` | excel-to-pdf engine fixture | See the fixture boundary in the testing report. |
| CSV ↔ PDF Converter | `/csv-to-pdf` | csv-to-pdf engine fixture | See the fixture boundary in the testing report. |
| Markdown to PDF | `/markdown-to-pdf` | markdown-to-pdf engine fixture | See the fixture boundary in the testing report. |
| HTML to PDF | `/html-to-pdf` | html-to-pdf engine fixture | Supported HTML subset and embedded images. |
| Word to PDF | `/word-to-pdf` | word-to-pdf engine fixture | Supported DOCX text, images and formatting. |
| PDF to Word | `/pdf-to-word` | pdf-to-word engine fixture | Editable text reconstruction; scan/layout fidelity varies. |
| eBook to PDF | `/ebook-to-pdf` | ebook-to-pdf engine fixture | Supported EPUB spine and chapter content. |
| Fingerprint Generator | `/fingerprint-pdf` | fingerprint engine fixture | See the fixture boundary in the testing report. |
| Create PDF | `/create-pdf` | create-pdf engine fixture | Editor exports supported formatting. |
| P2P File Share | `/p2p-share` | Two-tab transfer, byte equality, ordering and receipt | Controlled two-browser signaling; public signaling availability varies. |
| Collab Whiteboard | `/whiteboard` | PNG pixels and shared board state | Local canvas and controlled two-browser session. |
| Chat with PDF (AI) | `/chat-with-pdf` | UI, explicit request and streamed answer | Gemini streaming with intercepted provider response. |
| AI PDF Summarizer | `/ai-summarizer` | Source excerpts and downloaded text | On-device sentence extraction verified; live Gemini generation unverified. |
| PDF to Excel | `/pdf-to-excel` | pdf-to-excel engine fixture | Position-based table inference. |
| Headers & Footers | `/headers-footers` | headers-footers engine fixture | See the fixture boundary in the testing report. |
| Images to PDF | `/images-to-pdf` | images-to-pdf engine fixture | See the fixture boundary in the testing report. |
| Searchable PDF (OCR) | `/ocr-pdf` | ocr engine fixture | English scan recognized; other languages and scan quality vary. |
| Extract Text | `/pdf-to-text` | pdf-to-text engine fixture | See the fixture boundary in the testing report. |
| PDF to Grayscale | `/pdf-to-grayscale` | pdf-to-grayscale engine fixture | See the fixture boundary in the testing report. |
| Add Page Numbers | `/add-page-numbers` | page-numbers engine fixture | See the fixture boundary in the testing report. |
| Add Watermark | `/watermark-pdf` | watermark engine fixture | See the fixture boundary in the testing report. |
| Edit PDF & Add Signature | `/edit-pdf` | edit-pdf engine fixture | Text, forms and graphic edits; original covered text may remain recoverable. |
| Add Text to PDF | `/add-text-to-pdf` | add-text engine fixture | See the fixture boundary in the testing report. |
| Crop & Resize | `/crop-pdf` | crop engine fixture | See the fixture boundary in the testing report. |
| Resize PDF Pages | `/resize-pdf` | resize engine fixture | See the fixture boundary in the testing report. |
| Encrypt PDF | `/protect-pdf` | protect engine fixture | See the fixture boundary in the testing report. |
| Unlock PDF | `/unlock-pdf` | unlock engine fixture | See the fixture boundary in the testing report. |
| Edit PDF Metadata | `/pdf-metadata-editor` | metadata-editor engine fixture | See the fixture boundary in the testing report. |
| PDF Page Counter | `/pdf-page-counter` | page-counter engine fixture | See the fixture boundary in the testing report. |
| Compare PDFs | `/compare-pdfs` | compare engine fixture | See the fixture boundary in the testing report. |
| Flatten PDF | `/flatten-pdf` | flatten engine fixture | See the fixture boundary in the testing report. |
| Redact PDF | `/redact-pdf` | redact engine fixture | See the fixture boundary in the testing report. |
| Privacy Risk Scanner | `/privacy-scan` | privacy-scan engine fixture | See the fixture boundary in the testing report. |
| Invert PDF Colours | `/invert-pdf` | invert engine fixture | See the fixture boundary in the testing report. |
| Repair PDF | `/repair-pdf` | repair engine fixture | Can recover some damaged structures; missing content cannot always be reconstructed. |
| Scan Document | `/scan-to-pdf` | scan-to-pdf engine fixture | Photo input verified; physical camera unverified. |
| PDF to EPUB | `/pdf-to-epub` | pdf-to-epub engine fixture | See the fixture boundary in the testing report. |
| PDF to HTML | `/pdf-to-html` | pdf-to-html engine fixture | See the fixture boundary in the testing report. |
| GST Invoice Generator | `/gst-invoice` | gst-invoice engine fixture | See the fixture boundary in the testing report. |
| POS Bill Generator | `/pos-billing` | pos-billing engine fixture | See the fixture boundary in the testing report. |
| Resume Builder | `/latex-resume` | latex-resume engine fixture | See the fixture boundary in the testing report. |
| Delete PDF Pages | `/remove-pdf-pages` | remove-pages engine fixture | See the fixture boundary in the testing report. |
| Sign PDF | `/sign-pdf` | sign-pdf engine fixture | See the fixture boundary in the testing report. |
| PDF to Markdown | `/pdf-to-markdown` | pdf-to-markdown engine fixture | See the fixture boundary in the testing report. |
| PDF to PowerPoint | `/pdf-to-powerpoint` | pdf-to-powerpoint engine fixture | Editable text or page imagery for scans. |
| PowerPoint to PDF | `/powerpoint-to-pdf` | powerpoint-to-pdf engine fixture | Text and supported slide structures only. |
| Fill PDF Form | `/pdf-forms` | pdf-forms engine fixture | See the fixture boundary in the testing report. |
| Translate PDF | `/translate-pdf` | UI, explicit request and translated text download | Translation transport and text export verified with a controlled provider response. |
| PDF to PDF/A | `/pdf-to-pdfa` | pdf-to-pdfa engine fixture | Archival metadata and output intent; independent conformance validation required. |
| PDF Workflow Builder | `/workflows` | Preset workflows with parsed PDF output | See the fixture boundary in the testing report. |
| Alternate & Mix PDF | `/alternate-mix-pdf` | alternate-mix engine fixture | See the fixture boundary in the testing report. |
| Why Is My PDF So Big? | `/pdf-size-analyzer` | pdf-size-analyzer engine fixture | See the fixture boundary in the testing report. |
| Split PDF by Text | `/split-pdf-by-text` | split-by-text engine fixture | See the fixture boundary in the testing report. |
| Split PDF by Bookmarks | `/split-pdf-by-bookmarks` | split-by-bookmarks engine fixture | See the fixture boundary in the testing report. |
| Split PDF in Half | `/split-pdf-in-half` | split-in-half engine fixture | See the fixture boundary in the testing report. |
| Split PDF by Size | `/split-pdf-by-size` | split-by-size engine fixture | See the fixture boundary in the testing report. |
| Flip PDF | `/flip-pdf` | Public export and page transform | See the fixture boundary in the testing report. |
| Multiple Pages Per Sheet | `/multiple-pages-per-sheet` | multiple-pages-per-sheet engine fixture | See the fixture boundary in the testing report. |
| PDF to ZIP | `/pdf-to-zip` | ZIP entries and original PDF bytes | See the fixture boundary in the testing report. |
| PDF to Handwriting | `/pdf-to-handwriting` | pdf-to-handwriting engine fixture | See the fixture boundary in the testing report. |
| Thumbmark Maker | `/thumbmark-generator` | PNG dimensions and transparency | See the fixture boundary in the testing report. |
| Text to Handwriting | `/text-to-handwriting` | text-to-handwriting engine fixture | See the fixture boundary in the testing report. |
| Handwriting to PDF | `/handwriting-to-pdf` | Photo OCR and reviewed PDF export | Photo OCR; accuracy for freehand writing varies. |
| Bates Numbering | `/bates-numbering` | bates-numbering engine fixture | See the fixture boundary in the testing report. |
| TXT to PDF | `/txt-to-pdf` | txt-to-pdf engine fixture | See the fixture boundary in the testing report. |
| Audio to PDF | `/audio-to-pdf` | PDF exported from typed transcript | Typed transcript export verified; microphone and live Gemini transcription unverified. |
| PDF to TIFF | `/pdf-to-tiff` | pdf-to-tiff engine fixture | See the fixture boundary in the testing report. |
| Extract Images from PDF | `/extract-images` | extract-images engine fixture | See the fixture boundary in the testing report. |
| PDF to Audio | `/pdf-to-audio` | Speech adapter and downloaded script | Speech dispatch and text script only; hardware audio depends on voices. |
| Remove Password | `/remove-password` | Shared unlock engine with correct and incorrect passwords | See the fixture boundary in the testing report. |
| Auto-Redact PII | `/auto-redact-pii` | auto-redact-pii engine fixture | See the fixture boundary in the testing report. |
| Redaction Checker | `/redaction-checker` | redaction-checker engine fixture | See the fixture boundary in the testing report. |
| GST Filing Prep | `/gst-filing-prep` | gst-filing-prep engine fixture | See the fixture boundary in the testing report. |
