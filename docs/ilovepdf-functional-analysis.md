# iLovePDF functional reference

On 29 November 2026, REA launched a temporary Chromium profile against the public Merge and Split routes. Merge exposed a heading and Split attached a file input. REA closed each browser. No user document, account, or reference source code was used. Merge evidence `ev_f7ff655a3b72d750bb55dc1ae5f39d0efe4da472ee749c8f53daeb66dad88796`. Split evidence `ev_ef8453c1d338a3702bf03537f6d9aa387a369c531016e65fcae67a87f03eb335`.

| Workflow | Published behavior | EditMyPDF implementation decision |
| --- | --- | --- |
| Merge | Select several PDFs, arrange files, process, download. The public page distinguishes upload and processing. | Preserve the ordered file list and assemble the output on-device. |
| Split and extract | Select ranges or individual pages. Extract into one PDF or multiple files. | Use page indexes and pdf-lib page copies. Check output page order and counts. |
| Organize and remove | Select page thumbnails to reorder or remove pages before export. | Offer explicit move controls alongside drag interactions. |
| Compression | The guide offers quality versus size settings. | Report actual output size. Already optimized files may have little room for improvement. |
| Editing | Page preview hosts positioned text, images and shapes with formatting controls. | Preserve the independent PDF.js editor and convert screen positions into PDF coordinates. |
| Conversion and security | The catalog includes Office conversion, OCR, PDF/A, passwords and redaction. | Use the existing browser engines and describe fidelity and archival limits individually. |

A separate Playwright run selected two synthetic single-page PDFs in the public merge picker. The rendered file list showed both names and the Merge PDF action. The browser blocked five non-read requests during the scenario. No upload or remote merge result was tested.

The guide documents downloads, password-protected input and account-dependent limits. The merge page exposes connection failure text. File upload, error recovery, paid behavior, reference output fidelity and mobile downloads were not independently exercised against the reference. Local fixture tests cover EditMyPDF separately.

Sources: [iLovePDF user guide](https://www.ilovepdf.com/help/documentation) and [public merge workflow](https://www.ilovepdf.com/merge_pdf).
