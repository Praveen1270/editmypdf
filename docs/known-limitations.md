# Known limitations

| Capability | Limits and implications |
| --- | --- |
| Archival PDF | Metadata and an output intent prepare a file for review. Full PDF/A conversion and independent conformance validation are unsupported. |
| Office conversion | Word, Excel and PowerPoint conversions support subsets of source features. Tables are inferred from text positions. Layout, graphics, formulas and merged cells may require manual review. Scans need OCR for editable text. |
| Editor | Text replacement can cover original marks and draw replacement text. Underlying text may be recoverable. Use the Redact tool to remove content. Font fallback and complex page layouts can change appearance. |
| Permanent redaction | The redaction engine rebuilds pages as images. Search, links, vectors, forms and accessibility structure can be lost. Text matching cannot locate words in image-only pages; manually inspect the pixels. |
| OCR | Accuracy depends on language data, scan quality and device memory. Asset downloads must complete before first use. |
| Compression and repair | Already optimized files may see little reduction. Damaged content streams or missing pages cannot always be reconstructed. |
| AI and translation | Local summarization selects original sentences. Generated summaries and chat use an existing optional Gemini integration. MyMemory and Gemini translation send extracted text and do not recreate original page layout. Live service output and quotas depend on providers. |
| Speech, camera and sharing | Device permissions, voice availability, microphone recognition and WebRTC connectivity vary. Reading aloud does not create an audio file. |
| Document size | Some paths allocate complete PDFs in memory or rasterize pages. Paging thumbnails reduces preview load. OCR and raster compression reuse one canvas per job. Merge, organize, OCR, compression and local summaries expose cancellation. Some other workspaces still run their operation to completion. Support for cancellation, preview and retry differs by route. |
| Mobile | Desktop browser engines with mobile viewport sizes do not establish compatibility with every physical iPhone, Android camera, download manager or low-memory device. |
| Performance and deployment | Local lab results cover the checkout. Field Core Web Vitals and deployed-host behavior require production traffic. |
