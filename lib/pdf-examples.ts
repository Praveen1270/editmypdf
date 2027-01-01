export const examples = {
  "edit-pdf": {
    title: "How do I fix one word on my CV without a watermark?",
    steps: [
      "Open the fictional CV, select Text and click the job title below Mira Sen’s name. Change “Desginer” to “Designer” and download the free copy.",
      "Reopen the file and check the font and spacing. In our test the corrected line displayed in Helvetica, but text extraction also found the old spelling. For automated résumé screening, correct the source document and export it again.",
      "Try the same CV as a scan. The letters are pixels, so you cannot select the job title. OCR can make the page searchable. Use redaction for sensitive information.",
    ],
    files: [["Selectable CV", "sample-cv"], ["Image-only CV", "sample-scan"]],
  },
  merge: {
    title: "How can I combine two statements without uploading them?",
    steps: [
      "Download the two fictional statements. Open your browser’s developer tools, select Network and clear the log before choosing the PDFs.",
      "Place January above February and click Merge 2 PDFs. Download the result and check that January is on page one and February is on page two.",
      "Inspect requests and their payloads for document uploads. The merge runs on your device. Page assets and analytics can still generate traffic. The combined limit is 150 MB and available memory may limit large batches.",
    ],
    files: [["January statement", "statement-january"], ["February statement", "statement-february"]],
  },
  compress: {
    title: "Will my scan fit a 500 KB application limit?",
    steps: [
      "Try each sample separately. Choose Target file size, select 500 KB and click Compress PDF. Check the downloaded size against the portal’s limit.",
      "In Chromium, the simulated scan went from 1,637,497 to 82,025 bytes. The 180-page text file went from 652,392 to 611,744 bytes and missed the target. Results vary by browser and file.",
      "Zoom in and check small print before submitting. Target mode may flatten pages into images. If the file is still too large, try a lower scan resolution or split it only if the portal accepts separate files.",
    ],
    files: [["Simulated scan", "sample-scan"], ["180-page text PDF", "sample-text"]],
  },
} as const;
