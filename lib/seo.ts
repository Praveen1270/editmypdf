import type { Metadata } from "next";
import { PDF_TOOLS } from "./tools-data";
import { SITE_CONFIG } from "./site-config";

export interface PageSeoConfig {
  title: string;
  description: string;
  canonical: string;
  keywords?: string[];
  noindex?: boolean;
  aiSummary?: string;
}

export function generatePageMetadata(config: PageSeoConfig): Metadata {
  const mdUrl =
    config.canonical === "/"
      ? `${SITE_CONFIG.url}/index.md`
      : `${SITE_CONFIG.url}${config.canonical.startsWith("/") ? config.canonical : `/${config.canonical}`}.md`;

  const summary = config.aiSummary || config.description;

  return {
    title: config.title,
    description: config.description,
    alternates: {
      canonical: config.canonical,
      types: {
        "text/markdown": mdUrl,
      },
    },
    other: {
      "ai-summary": summary,
    },
    openGraph: {
      title: `${config.title} | ${SITE_CONFIG.name}`,
      description: config.description,
      url: config.canonical,
      siteName: SITE_CONFIG.name,
      locale: "en_US",
      type: "website",
      images: [
        {
          url: "/icon-512.png",
          width: 512,
          height: 512,
          alt: `${config.title} - ${SITE_CONFIG.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${config.title} | ${SITE_CONFIG.name}`,
      description: config.description,
      images: ["/icon-512.png"],
    },
    robots: config.noindex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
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
  "edit-pdf": "Edit PDF Online: Edit Text, Forms & Sign Free",
  "sign-pdf": "Sign PDF Online: Draw, Type & Place Signatures",
  "pdf-forms": "Fill & Create PDF Forms Online Free",
  "redact": "Redact PDF Online: Permanently Black Out Text",
  "watermark": "Watermark PDF Online: Custom Text Stamps",
  "page-numbers": "Add Page Numbers to PDF Online Free",
  "headers-footers": "Add PDF Headers & Footers: Custom Text & Dates",
  "flatten-pdf": "Flatten PDF Forms & Annotations Permanently",
  "invert-pdf": "Invert PDF Colors: Dark Mode for Reading",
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
  "audio-to-pdf": "Transcribe Audio to PDF Locally in Your Browser",
  "pdf-to-images": "Convert PDF to JPG & PNG Images Free",
  "pdf-to-word": "Convert PDF to Word DOCX Online Free",
  "pdf-to-excel": "Convert PDF Tables to Excel XLSX Free",
  "pdf-to-powerpoint": "Convert PDF to PowerPoint Slides Online Free",
  "pdf-to-text": "Convert PDF to Text: Extract Content Free",
  "pdf-to-markdown": "Convert PDF to Markdown: Clean LLM Format",
  "pdf-to-html": "Convert PDF to HTML Web Page Free",
  "pdf-to-epub": "Convert PDF to EPUB Ebook for Kindle & Readers",
  "pdf-to-grayscale": "Convert PDF to Grayscale Black & White Free",
  "pdf-to-pdfa": "Convert PDF to PDF/A Archival Standard Free",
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
  "ocr-pdf": "OCR PDF Online: Make Scanned PDFs Searchable",
  "chat-with-pdf": "Chat with PDF: Private Browser AI Q&A",
  "ai-summarizer": "Summarize PDF with AI: Extract Key Takeaways",
  "translate-pdf": "Translate PDF Online: Keep Layout Intact",
  "compare": "Compare Two PDF Files: Visual & Text Diff",
  "gst-invoice": "GST Invoice Generator: Free Tax PDF Billing",
  "pos-billing": "POS Receipt PDF Generator: Instant Billing",
  "gst-filing-prep": "Prepare GST Filing PDF Pack: Merge & Bates",
  "p2p-share": "Share PDF Peer-to-Peer: Direct WebRTC Link",
  "whiteboard": "Online PDF Whiteboard: Draw & Export Free",
  "repair": "Repair Corrupted PDF: Rebuild XRef Tables Free",
  "page-counter": "PDF Page Counter: Inspect Dimensions & Count",
  "fingerprint-pdf": "Inspect PDF Font & Metadata Fingerprint Free",
};

export function generateToolMetadataById(toolId: string): Metadata {
  const tool = PDF_TOOLS.find((t) => t.id === toolId);
  if (!tool) {
    return generatePageMetadata({
      title: `PDF Tool - ${SITE_CONFIG.name}`,
      description: "Privacy-first PDF utility in your browser.",
      canonical: "/",
    });
  }

  const fullTitle =
    QUERY_FIRST_TITLES[tool.id] || `${tool.name}: Free & Private Browser PDF Tool`;

  return generatePageMetadata({
    title: fullTitle,
    description: tool.description,
    canonical: tool.href,
    aiSummary: `${tool.name} runs locally in your browser with zero server uploads. ${tool.description}`,
    keywords: [
      ...tool.keywords,
      "online pdf tool",
      "free pdf utility",
      "client side pdf",
      "private pdf editor",
      "no upload pdf",
    ],
  });
}
