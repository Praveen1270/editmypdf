# ihatepdf.cv — REA static investigation

Investigated 29 November 2026 using REA 6.10.1. Reference site: https://www.ihatepdf.cv/. No application source code was changed.

## Scope and verification

REA parsed 77 distinct shipped JavaScript files across three successful batches: 7 core/entry files, 2 AI files, and 68 additional tool/shared files. There were no syntax parse failures. All 77 analyzed files were fetched again from the live site and matched the captured bytes exactly. The original HTTP capture contains 114 JavaScript assets plus HTML and capture metadata. This is a shipped-code investigation, not a complete source recovery or a runtime/output-quality certification.

The first larger analysis exceeded the REA retained representation allowance. Subsequent runs used smaller semantic graph budgets. Their syntax examination succeeded, but semantic relationships are partial and omitted nodes/unknowns remain explicitly recorded. Dependencies outside each selected batch were not implicitly analyzed.

## Findings

| Area | Observed shipped implementation | Evidence |
| --- | --- | --- |
| Chat with PDF | PDF.js text extraction; Gemini 2.5 Flash streaming request; user key optionally stored under gemini_api_key in localStorage. This path sends document context to an external AI API. | AI batch; ChatWithPDFTool-DEPcegRm.js |
| Summarizer | Module worker with Transformers.js; summarization model Xenova/distilbart-cnn-6-6 and QA model Xenova/distilbert-base-uncased-distilled-squad; Tesseract dependency for OCR. Model downloads are separate from document processing. | AI batch; Summarytool-Dh5djz3M.js |
| Audio to PDF | Transformers.js automatic-speech-recognition pipeline; Whisper small/medium English and multilingual variants plus large-v3; GPU capability check. | Extended batch; AudioToPdfTool-CxC-oXgd.js |
| TIFF export | RGB, grayscale and black-and-white presets; LZW, Deflate, PackBits, uncompressed and CCITT G4 options; fax preset; strip-oriented beginPage rendering code. Encoder dependencies and resulting TIFF validity were not tested. | Core batch; PdfToTiffTool-BwJM2Z6n.js |
| Word to PDF | docx-preview rendering plus jsPDF, canvas and fallback raster capture; font fetching. The presence of these paths does not establish exact layout fidelity. | Core batch; WordToPdfTool-BTRFx-pT.js |
| PowerPoint to PDF | jsPDF and HTML/canvas conversion paths, including a separate PDF building path and font loading. Output fidelity remains untested. | Core batch; PptxToPdfTool-C1JBO0ry.js |
| Compression | Compression-level and target-file-size controls; abort/cancel code; PDF.js preview; a separately imported compression client. Advertised reduction percentages were not independently verified. | Core batch; CompressTool-DIzlgTzq.js |
| Persistence | Static references to localStorage and IndexedDB across tools, including workflow history and fingerprint history. These references do not establish the full stored payload or retention lifecycle. | Core and extended batches |

## Tool families present in captured shipped chunks

- Pages: merge, split, advanced split, split by bookmarks/text/size/half, alternate mix, delete, organize, rotate, flip, N-up, size analyzer.
- Editing: PDF editor, editor lab, form filling, crop/resize, watermark, page numbers, headers/footers, Bates numbering, metadata, text extraction, image extraction.
- Conversion: Word, Excel, PowerPoint, HTML, Markdown, CSV, TXT, images, EPUB/eBook, JPG, TIFF, ZIP, PDF to Word/Excel/PowerPoint/HTML/EPUB, rich-text PDF creation.
- Security: encryption, unlock/remove password, redaction, redaction checker, flatten, privacy scanner, fingerprints, repair.
- AI/media: OCR, Gemini chat, local summarization, audio transcription, PDF audio, handwriting conversion.
- Business and sharing: GST invoices, GST filing preparation, POS billing, document scanning, P2P sharing, collaborative whiteboard, workflows, thumbmarks, LaTeX resumes.

Chunk presence identifies implementation surfaces; it is not proof every feature runs successfully. Routes may be aliases or landing pages and must not be counted as distinct tools.

## REA evidence

- Core batch: ev_3ca62c0a7d96d5ffc70d6329abc38852f058069306f00a652bee4a9a31afa10a
- AI batch: ev_b25ec349f2941e721c52cd451dea72d91561b1173f5a4c2911ab820283773af4
- Extended batch: ev_5430b9419dd70ef22c9959662fa98407ebba5b8d47633fe5ed4b51e58c6b13aa

Saved artifacts: .audit/ihatepdf-rea-evidence.json (complete retained REA bundle); .audit/ihatepdf-live-verification.json (77 current-file hashes); .audit/ihatepdf-rea-observations.json (derived endpoint/storage/worker observations with source ranges and Evidence IDs).

## Declared route candidates

- `/`
- `/about`
- `/add-watermark`
- `/adobe-acrobat-alternative`
- `/alternate-mix-pdf`
- `/audio-to-pdf`
- `/auto-redact-pii`
- `/bates-numbering`
- `/blog`
- `/blog/:slug`
- `/bmp-to-pdf`
- `/chat-with-pdf`
- `/collab-whiteboard`
- `/compare-pdfs`
- `/compress-bench`
- `/compress-pdf`
- `/compress-pdf-to-100kb`
- `/compress-pdf-to-1mb`
- `/compress-pdf-to-200kb`
- `/compress-pdf-to-2mb`
- `/compress-pdf-to-300kb`
- `/compress-pdf-to-500kb`
- `/compress-pdf-to-50kb`
- `/create-pdf`
- `/crop-resize-pdf`
- `/csv-to-pdf`
- `/delete-pdf-pages`
- `/ebook-to-pdf`
- `/edit-pdf-metadata`
- `/edit-pdf-text`
- `/encrypt-pdf`
- `/excel-to-pdf`
- `/extract-images`
- `/extract-pdf-pages`
- `/extract-text`
- `/fill-pdf-form`
- `/fingerprint-pdf`
- `/flatten-pdf`
- `/flip-pdf`
- `/gif-to-pdf`
- `/gst-filing-prep`
- `/gst-invoice`
- `/handwriting-to-pdf`
- `/headers-footers`
- `/hi/pdf-compress`
- `/hi/pdf-edit`
- `/hi/pdf-ko-jpg`
- `/hi/pdf-ko-word`
- `/hi/pdf-merge`
- `/hi/pdf-password-hataye`
- `/hi/photo-ko-pdf`
- `/html-to-pdf`
- `/id/gabungkan-pdf`
- `/id/jpg-ke-pdf`
- `/id/kompres-pdf`
- `/id/kompres-pdf-1-mb`
- `/id/kompres-pdf-2-mb`
- `/id/kompres-pdf-200-kb`
- `/id/kompres-pdf-500-kb`
- `/id/pdf-ke-word`
- `/id/scan-ke-pdf`
- `/ilovepdf-alternative`
- `/images-to-pdf`
- `/invert-pdf`
- `/jfif-to-pdf`
- `/latex-resume`
- `/markdown-to-pdf`
- `/merge-pdf`
- `/multiple-pages-per-sheet`
- `/ocr-pdf`
- `/organize-pages`
- `/p2p-share`
- `/page-numbers`
- `/pdf-size-analyzer`
- `/pdf-to-audio`
- `/pdf-to-csv`
- `/pdf-to-epub`
- `/pdf-to-excel`
- `/pdf-to-handwriting`
- `/pdf-to-html`
- `/pdf-to-jpg`
- `/pdf-to-jpg-300-dpi`
- `/pdf-to-jpg-600-dpi`
- `/pdf-to-png`
- `/pdf-to-pptx`
- `/pdf-to-tiff`
- `/pdf-to-word`
- `/pdf-to-zip`
- `/png-to-pdf`
- `/pos-billing`
- `/pptx-to-pdf`
- `/privacy-scanner`
- `/redact-pdf`
- `/redaction-checker`
- `/remove-password`
- `/repair-pdf`
- `/resources`
- `/rotate-pdf`
- `/scan-to-pdf`
- `/sign-pdf`
- `/smallpdf-alternative`
- `/split-pdf`
- `/split-pdf-by-bookmarks`
- `/split-pdf-by-size`
- `/split-pdf-by-text`
- `/split-pdf-in-half`
- `/summarize-pdf`
- `/svg-to-pdf`
- `/technical-blog`
- `/terms`
- `/text-to-handwriting`
- `/thumbmark-generator`
- `/tiff-to-pdf`
- `/txt-to-pdf`
- `/unlock-pdf`
- `/webp-to-pdf`
- `/word-to-pdf`
- `/workflow`

## Analyzed shipped files

- `AlternateMixTool-BckYgj8U.js`
- `AudioToPdfTool-CxC-oXgd.js`
- `BatesNumberingTool-p3YA6wWt.js`
- `ChatWithPDFTool-DEPcegRm.js`
- `CollabWhiteboardTool-CJFHXhZ9.js`
- `ComparePDFTool-DtEgb1oJ.js`
- `CompressBenchTool-B5UyZpSv.js`
- `CompressTool-DIzlgTzq.js`
- `CropResizeTool-DVF9jqjA.js`
- `CsvPdfTool-gIZGQaqT.js`
- `DeletePagesTool-Bj63xwv0.js`
- `DocScanTool-9tIZVPX_.js`
- `EbookToPdfTool-BtdcEoj5.js`
- `EditMetadataTool-CJRoINWP.js`
- `EditPdfTool-bwUUd5hs.js`
- `EncryptPdfTool-7PHqz9-L.js`
- `Exceltopdftool-D0yeWxhc.js`
- `ExtractImagesTool-X1Vl1PUF.js`
- `ExtractTextTool-zJ5FlAxK.js`
- `FillFormTool-CPxY1WFt.js`
- `FingerprintTool-CgCglfBO.js`
- `FlattenPdfTool-DfARydMu.js`
- `FlipPdfTool-CSJIvKtW.js`
- `GSTFilingPrepTool-B1X6fDI8.js`
- `Gstinvoicetool-q8QT1wnw.js`
- `HandwritingToPdfTool-CRHhKxFF.js`
- `HeadersFootersTool-Igy0GFpV.js`
- `HtmlToPdfTool-B02UhWXp.js`
- `ImagesToPdfTool-DtYKosVU.js`
- `Invertpdftool-DluGcLal.js`
- `LatexResumeTool-BlnbtnYa.js`
- `MarkdownToPdfTool-CFdhqq7g.js`
- `MergeTool-BOH0mxXv.js`
- `NupTool-Dv25Hsd-.js`
- `OcrTool-BArMz03b.js`
- `OrganizeTool-X5vLdlj-.js`
- `P2pShareTool1-BINz_AI_.js`
- `PageNumbersTool-BNZGh9Ol.js`
- `PdfEditorLabTool-v9Pr8j1I.js`
- `PdfSizeAnalyzerTool-59Q5QfZC.js`
- `PdfToDocxTool-2DV2burx.js`
- `PdfToExcelTool-C2Q0JW7f.js`
- `PdfToHandwritingTool-D4h7NnWM.js`
- `PdfToHtmlTool-0WIS9FKk.js`
- `PdfToJpgTool-CM0qYu7Y.js`
- `PdfToPptxTool-DDOEPkOT.js`
- `PdfToTiffTool-BwJM2Z6n.js`
- `Pdftoaudiotool-Co8RC5t7.js`
- `Pdftoepubtool-CaebFFuO.js`
- `Pdftoziptool-BoBSvEZQ.js`
- `PosBillTool-CptNNB-6.js`
- `PptxToPdfTool-C1JBO0ry.js`
- `PrivacyRiskScannerTool-ChoU7ERL.js`
- `RedactTool-CnbKvUWI.js`
- `RedactionCheckerTool-BARiutkK.js`
- `RemovePasswordTool-CcNM0L6o.js`
- `RepairTool-eHETUgzy.js`
- `RotatePdfTool-l1vj95cP.js`
- `SplitAdvancedTool-ipLZWChF.js`
- `SplitByBookmarksTool-Cd2oQb8Z.js`
- `SplitByHalfTool-Cg9Wdwve.js`
- `SplitBySizeTool-Bc8qR9Id.js`
- `SplitByTextTool-D_LTCCg6.js`
- `SplitPagesTool-BtrVhiVs.js`
- `Summarytool-Dh5djz3M.js`
- `TextToHandwritingTool-Ci4gS0vh.js`
- `TextToPdfTool-uhn6MSxc.js`
- `ThumbmarkTool-r7ddxNln.js`
- `TxtToPdfTool-CoSZTR8R.js`
- `UnlockPdfTool-POAQbumu.js`
- `WatermarkTool-CRcD69Fl.js`
- `WordToPdfTool-BTRFx-pT.js`
- `WorkflowTool-bAqS-uT6.js`
- `index-DVDdkdEA.js`
- `toolkit-CROzfnuh.js`
- `toolkit-nHuzOJ19.js`
- `toolui-DcYHWF5F.js`

## Remaining unknowns

Browser interactions, successful downloads, conversion fidelity, OCR accuracy, actual network traffic, security output properties, memory use and mobile behavior were not tested. The complete runtime route set and dynamically resolved dependencies remain unknown. Marketing claims such as all documents remaining local must be assessed per tool; the Gemini chat code has an external request path.
