import { toolCapability } from "./tool-capabilities";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PDF_TOOLS } from "./tools-data";
import { SITE_CONFIG } from "./site-config";

export interface PageSeoConfig {
  title: string;
  description: string;
  canonical: string;
  image?: { url: string; width: number; height: number; alt: string };
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  keywords?: string[];
  noindex?: boolean;
  includeMarkdown?: boolean;
  aiSummary?: string;
}

function fitWords(value: string, limit: number): string {
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length <= limit) return text;
  const words = text.slice(0, limit + 1);
  const boundary = words.lastIndexOf(" ");
  if (boundary < 1) throw new Error("Metadata needs a shorter opening word");
  return words.slice(0, boundary).replace(/[.,:;|–—-]+$/, "").trimEnd();
}

export function generatePageMetadata(config: PageSeoConfig): Metadata {
  const baseTitle = fitWords(config.title.trim().replace(/(?:\.{3}|…)+$/, ""), 60);
  const branded = baseTitle + " | " + SITE_CONFIG.name;
  const title = branded.length <= 60 && !baseTitle.includes(SITE_CONFIG.name) ? branded : baseTitle;
  const description = fitWords(config.description.trim() || SITE_CONFIG.description, 160);
  if (description.length < 70) throw new Error("Short metadata description for " + config.canonical);
  const pathname = new URL(config.canonical, SITE_CONFIG.url).pathname.replace(/\/+$/, "") || "/";
  const canonical = SITE_CONFIG.url + pathname;
  const markdown = SITE_CONFIG.url + (pathname === "/" ? "/index" : pathname) + ".md";
  const image = config.image ?? SITE_CONFIG.socialImage;
  const images = [{ ...image, url: new URL(image.url, SITE_CONFIG.url).href }];

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical,
      ...(config.noindex || config.includeMarkdown === false ? {} : { types: { "text/markdown": markdown } }),
    },
    other: { "ai-summary": config.aiSummary || description },
    openGraph: {
      ...(config.type === "article"
        ? { type: "article", publishedTime: config.publishedTime, modifiedTime: config.modifiedTime }
        : { type: "website" }),
      title,
      description,
      url: canonical,
      siteName: SITE_CONFIG.name,
      locale: "en_US",
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
    ...(config.noindex ? { robots: { index: false, follow: true } } : {}),
    keywords: config.keywords,
  };
}

// Query-first SERP titles (40-55 chars before brand suffix) aligned to search intent
const QUERY_FIRST_TITLES: Record<string, string> = {
  "scan-to-pdf": "Scan to PDF Online: Camera & Photo Scans Free",
  "workflows": "Automate PDF Workflows: Chain Steps Locally",
  "merge": "Merge PDF Files Online: Free & Private",
  "split": "Split PDF Online: Extract & Divide Pages Free",
  "organize": "Organize PDF Pages: Reorder, Rotate & Delete",
  "rotate": "Rotate PDF Online: Fix Page Orientation Free",
  "extract": "Extract PDF Pages: Save Selected Pages Free",
  "compress": "Compress PDF Online: Reduce File Size Free",
  "crop": "Crop PDF Online: Trim Page Margins Free",
  "resize": "Resize PDF Pages: A4, Letter & Custom",
  "remove-pages": "Delete PDF Pages Online: Remove Unwanted Pages",
  "alternate-mix": "Alternate & Mix PDF: Interleave Duplex Scans",
  "pdf-size-analyzer": "PDF Size Analyzer: See Why Your PDF Is Big",
  "split-by-text": "Split PDF by Text: Divide at Matching Phrases",
  "split-by-bookmarks": "Split PDF by Bookmarks: Export Each Chapter",
  "split-in-half": "Split PDF in Half: Cut Pages & 2-Up Spreads",
  "split-by-size": "Split PDF by Size: Keep Parts Under MB Limit",
  "flip": "Flip PDF Pages: Mirror Horizontally or Vertically",
  "multiple-pages-per-sheet": "Multiple Pages Per Sheet: Print 2-Up & 4-Up PDFs",
  "pdf-to-zip": "PDF to ZIP Converter: Package Pages & Docs",
  "edit-pdf": "Free Online PDF Editor Without Watermark",
  "sign-pdf": "Sign PDF Online: Draw, Type & Place Signatures",
  "pdf-forms": "Fill & Create PDF Forms Online Free",
  "redact": "Redact PDF Online: Permanently Black Out Text",
  "watermark": "Watermark PDF Online: Custom Text Stamps",
  "page-numbers": "Add Page Numbers to PDF Online Free",
  "headers-footers": "Add PDF Headers & Footers: Custom Text & Dates",
  "flatten": "Flatten PDF Forms & Annotations Permanently",
  "invert": "Invert PDF Colors: Dark Mode for Reading",
  "add-text": "Add Text to PDF: Insert Notes & Labels Free",
  "pdf-to-handwriting": "Convert PDF Text to Realistic Handwriting Free",
  "bates-numbering": "Bates Numbering PDF: Legal Sequential Stamping",
  "thumbmark-generator": "Stamp Thumbmark onto PDF Online Free",
  "images-to-pdf": "Convert Images to PDF: JPG, PNG & WebP Free",
  "word-to-pdf": "Convert Word to PDF Online: DOCX to PDF Free",
  "excel-to-pdf": "Convert Excel to PDF Online: XLSX & XLS Free",
  "powerpoint-to-pdf": "Convert PowerPoint to PDF: PPTX Slides Free",
  "csv-to-pdf": "Convert CSV to PDF: Clean Formatted Tables",
  "markdown-to-pdf": "Convert Markdown to PDF: Live Render Free",
  "html-to-pdf": "Convert HTML to PDF Online: Clean Page Output",
  "ebook-to-pdf": "Convert EPUB Ebook to PDF Online Free",
  "latex-resume": "LaTeX Resume PDF Builder: Developer CV Free",
  "create-pdf": "Create Blank PDF Online: Custom Paper Sizes",
  "txt-to-pdf": "Convert TXT Text Files to PDF Online Free",
  "text-to-handwriting": "Convert Text to Handwriting PDF Free",
  "handwriting-to-pdf": "Handwriting Notes to PDF: Enhance Photo Scans",
  "audio-to-pdf": "Transcribe Audio and Export a PDF",
  "pdf-to-images": "Convert PDF to JPG & PNG Images Free",
  "pdf-to-word": "PDF to Word Converter: Editable DOCX for Free",
  "pdf-to-excel": "Convert PDF Tables to Excel XLSX Free",
  "pdf-to-powerpoint": "Convert PDF to PowerPoint Slides Online Free",
  "pdf-to-text": "Convert PDF to Text: Extract Content Free",
  "pdf-to-markdown": "Convert PDF to Markdown: Clean LLM Format",
  "pdf-to-html": "Convert PDF to HTML Web Page Free",
  "pdf-to-epub": "Convert PDF to EPUB Ebook for Kindle & Readers",
  "pdf-to-grayscale": "Convert PDF to Grayscale Black & White Free",
  "pdf-to-pdfa": "Prepare PDF Archival Metadata and Output Intent",
  "pdf-to-tiff": "Convert PDF to Multi-Page TIFF Images Free",
  "extract-images": "Extract Embedded Images from PDF Free",
  "pdf-to-audio": "PDF to Audio Converter: Listen Offline Free",
  "protect": "Password Protect PDF: AES-256 Encryption Free",
  "unlock": "Unlock PDF Online: Remove Password Free",
  "remove-password": "Remove PDF Password Permanently Free",
  "metadata-editor": "PDF Metadata Editor: Edit & Strip Tags Free",
  "privacy-scan": "PDF Privacy Scanner: Detect PII & Hidden Data",
  "auto-redact-pii": "Auto-Redact PII in PDF: Scrub Emails & SSNs",
  "redaction-checker": "PDF Redaction Checker: Audit Unapplied Marks",
  "ocr": "OCR PDF Online: Make Scanned PDFs Searchable",
  "chat-with-pdf": "Chat with PDF Text Using Gemini",
  "ai-summarizer": "Summarize PDF with AI: Extract Key Takeaways",
  "translate-pdf": "Translate PDF Text and Download a PDF",
  "compare": "Compare Two PDF Files: Visual & Text Diff",
  "gst-invoice": "GST Invoice Generator: Free Tax PDF Billing",
  "pos-billing": "POS Receipt PDF Generator: Instant Billing",
  "gst-filing-prep": "Prepare GST Filing PDF Pack: Merge & Bates",
  "p2p-share": "Share PDF Peer-to-Peer: Direct WebRTC Link",
  "whiteboard": "Online PDF Whiteboard: Draw & Export Free",
  "repair": "Repair Corrupted PDF: Rebuild XRef Tables Free",
  "page-counter": "PDF Page Counter: Inspect Dimensions & Count",
  "fingerprint": "Fingerprint PDF Copies for Each Recipient",
};

const TOOL_DESCRIPTIONS: Record<string, string> = {
  "organize": "Organize a PDF using page thumbnails. Move pages into reading order, duplicate a page you need twice, or remove unwanted pages before downloading.",
  "excel-to-pdf": "Convert an XLSX or XLS spreadsheet to a paginated PDF for sharing. Review the exported tables, cell colors and merged cells before printing.",
  "csv-to-pdf": "Turn a CSV file into a paginated PDF table with detected column headers. Download a readable copy of your spreadsheet data for printing or sharing.",
  "markdown-to-pdf": "Convert a Markdown file or pasted text into a formatted PDF. Choose A4 or Letter paper and set the font size before downloading your document.",
  "html-to-pdf": "Paste HTML source or open an HTML file and convert it to a PDF in your browser. Choose A4 or US Letter for the downloadable document.",
  "word-to-pdf": "Convert a Word document into a PDF in your browser. Review how headings, lists and tables appear in the exported file before sending it to a reader.",
  "ebook-to-pdf": "Turn a DRM-free EPUB book into a paginated PDF for reading or printing. Download a copy you can open in a PDF viewer without an e-book app.",
  "fingerprint": "Create a separately marked PDF for each recipient. Save the recipient table and use it to identify which copy a returned document came from.",
  "create-pdf": "Write a document in your browser, format headings and lists, and export it to PDF. Choose A4 or US Letter paper before downloading the finished file.",
  "p2p-share": "Share a file directly between two browsers over a peer connection. Keep both browsers open during the transfer so the recipient can save their copy.",
  "whiteboard": "Draw together on a shared whiteboard in your browser. Send the session link to a collaborator so you can sketch and review the same canvas.",
  "chat-with-pdf": "Ask questions about a PDF using your Gemini API key. The tool sends document text to Gemini and streams answers with page citations for review.",
  "ai-summarizer": "Summarize a PDF by extracting key sentences locally in your browser, or use the optional Gemini integration to generate a summary from document text.",
  "pdf-to-excel": "Extract tables from a PDF and download an Excel workbook. Open the spreadsheet to check columns, correct extracted values and continue your analysis.",
  "headers-footers": "Add headers and footers to a PDF with custom text, dates and page numbers. Download the updated document with consistent labels across its pages.",
  "images-to-pdf": "Combine photos and graphics into a PDF in your browser. Choose the page size, orientation and margins to fit the images before exporting.",
  "ocr": "Recognize text in scanned PDF pages using OCR. Export the recognized words as plain text or download a searchable PDF with an invisible text layer.",
  "page-numbers": "Add page numbers to a PDF with a live placement preview. Choose a number format and position, then export a copy with the numbering applied.",
  "watermark": "Stamp a text watermark across PDF pages in your browser. Adjust the color, rotation and opacity so the mark remains legible over the page content.",
  "add-text": "Add text to selected PDF pages with visual placement controls. Position notes, dates or labels where they belong, then download your annotated copy.",
  "crop": "Crop PDF pages by setting numeric margins. Trim the same edges throughout a document or apply the new page boundaries only to selected pages.",
  "resize": "Resize PDF pages to A4, US Letter, A3 or Legal paper. Scale the existing page content to the new dimensions and download a copy for printing.",
  "protect": "Set an opening password on a PDF using AES-256 encryption in your browser. Download the protected document and share the password separately.",
  "flatten": "Flatten interactive PDF form fields and annotations into fixed page content. Export a copy that preserves the filled values for reading and printing.",
  "redact": "Choose sensitive areas to redact from a PDF and export a copy with those regions blacked out. Review the result before sharing the document.",
  "privacy-scan": "Inspect a PDF for hidden metadata, embedded attachments, scripts and image EXIF information. Review the findings and download a cleaned copy.",
  "invert": "Invert PDF page colors for easier reading on a dark background, or apply a sepia or grayscale effect and download a copy with the new appearance.",
  "repair": "Try to recover readable content from a damaged or truncated PDF in your browser. Download the recovered document and check which pages were restored.",
  "scan-to-pdf": "Capture paper documents with your camera, enhance the scanned pages and export them as a PDF. Review the page images before saving the document.",
  "pdf-to-epub": "Turn a PDF into an EPUB e-book for reading in a compatible app or on an e-reader. Download the converted book and check its reading order.",
  "pdf-to-html": "Convert PDF pages into a single HTML file. Choose positioned text to retain the page layout or reflowable text for a flexible reading view.",
  "gst-invoice": "Prepare a GST invoice with seller and buyer details, line items and CGST/SGST or IGST calculations. Download a PDF copy for your billing records.",
  "pos-billing": "Build a product catalog, add items to a cart and generate GST receipts in your browser. Use locally saved sales records to review billing reports.",
  "latex-resume": "Build a resume with four typeset templates and edit your experience, skills and education. Download a PDF for applications or export the LaTeX source.",
  "remove-pages": "Remove selected pages from a PDF while keeping the rest of the document in order. Download a new copy and keep the original file for reference.",
  "sign-pdf": "Draw or type a visual signature and place it on a PDF page. Check its position on the document before downloading a copy with your signature.",
  "pdf-to-markdown": "Extract text from PDF pages and format it as Markdown with headings. Download the result for editing in a text editor or a documentation project.",
  "pdf-to-powerpoint": "Extract text from PDF pages into a PowerPoint presentation. Download the PPTX file and review the slides before editing or sharing them.",
  "powerpoint-to-pdf": "Extract the text from a PowerPoint presentation and save it as a PDF. Share a readable copy of your slide text with people who use a PDF viewer.",
  "pdf-forms": "Open a PDF with interactive form fields, enter the requested information and download the completed document. Review the saved answers before sharing.",
  "translate-pdf": "Extract text from a PDF in your browser, choose a language and send the text to an online translation service. Download the translated result.",
  "pdf-to-pdfa": "Prepare a PDF for archival review by adding metadata and an output intent. Check the exported file with an independent PDF/A validator before archiving.",
  "workflows": "Run two PDF tasks in sequence in your browser. Merge and compress documents in one workflow, or rotate pages before adding page numbers.",
  "alternate-mix": "Combine separate front and back scans by taking one page from each PDF in turn. Download the interleaved document and check the reading order.",
  "pdf-size-analyzer": "Find what makes a PDF large by inspecting embedded images, fonts, page streams and metadata. Use the breakdown to decide what to compress.",
  "split-by-text": "Split a PDF wherever a page contains a heading, invoice number or other marker text. Use a repeated phrase to separate records into individual files.",
  "split-by-bookmarks": "Split a PDF into separate files using its outline bookmarks. Export chapters or sections without looking up and entering their page ranges by hand.",
  "split-in-half": "Split a PDF at its midpoint to create two documents, or cut each scanned spread down the middle to turn facing pages into individual pages.",
  "split-by-size": "Divide a PDF into sequential parts for a file-size limit. Set a target in MB or KB and check the exported parts before uploading them.",
  "flip": "Mirror PDF pages horizontally, vertically or in both directions. Apply the flip to selected pages or to the whole document while preserving vector graphics.",
  "multiple-pages-per-sheet": "Arrange several PDF pages on each sheet for handouts or printing. Choose a preset layout or set a custom grid to control how many pages fit.",
  "pdf-to-zip": "Package multiple PDFs in one compressed ZIP archive in your browser. Set filenames and download a single archive to store or share the documents together.",
  "thumbmark-generator": "Turn a photo of an inked thumbprint on white paper into a transparent PNG. Isolate the ridges from the background for placement on a document.",
  "pdf-to-audio": "Listen to PDF text with your browser’s built-in speech engine. Choose a voice, change the reading speed and move between pages as you listen.",
  "remove-password": "Remove opening-password protection from a PDF when you know its password. Unlock the file in your browser and download a copy for future access."
};

export function generateToolMetadataById(toolId: string): Metadata {
  const tool = PDF_TOOLS.find((t) => t.id === toolId);
  if (!tool) notFound();

  const fullTitle =
    QUERY_FIRST_TITLES[tool.id] || `${tool.name}: Free & Private Browser PDF Tool`;

  return generatePageMetadata({
    title: fullTitle,
    description: TOOL_DESCRIPTIONS[tool.id] ?? tool.description,
    canonical: tool.href,
    aiSummary: toolCapability(tool.id)?.detail || tool.description,
    keywords: [
      ...tool.keywords,
      "online pdf tool",
      "free pdf utility",
      ...(toolCapability(tool.id)?.external ? [] : ["local PDF processing"]),
    ],
  });
}
