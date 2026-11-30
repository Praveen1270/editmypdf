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
  "ai-summarizer": "Extract key sentences from your PDF in your browser, or choose the optional Gemini summary to condense the document.",
  "ebook-to-pdf": "Convert a DRM-free EPUB e-book into a paginated PDF that you can download and read in a PDF viewer.",
  invert: "Invert the colors of your PDF pages or apply a sepia or grayscale effect, then download a copy with the new colors.",
  "pdf-to-epub": "Convert your PDF into an EPUB e-book for reading in Apple Books or on a compatible Kindle or Kobo device.",
  "pdf-to-excel": "Extract tables from a PDF and download an Excel workbook so you can review and edit the extracted data.",
  "pdf-to-markdown": "Extract text from a PDF and format it as Markdown with headings for use in a text editor or documentation.",
  "pdf-to-powerpoint": "Extract text from PDF pages and convert it into a PowerPoint presentation that you can download as a PPTX file.",
  "powerpoint-to-pdf": "Extract slide text from a PowerPoint presentation and download it as a PDF document for reading or sharing.",
  "remove-pages": "Select the pages you want to delete from a PDF, then download a new document containing the remaining pages.",
  "sign-pdf": "Add a visual signature to a page of your PDF, position it on the document, and download the signed copy.",
  whiteboard: "Open a shared whiteboard and draw with other people on the same canvas by sharing a link to the session.",
  workflows: "Run two PDF tasks in sequence, such as merging and compressing files or rotating pages and adding page numbers.",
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
