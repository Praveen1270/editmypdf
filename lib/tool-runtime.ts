import { toolCapability } from "./tool-capabilities";

const inputTypes: Record<string, string[]> = {
  "word-to-pdf": ["DOCX"], "excel-to-pdf": ["XLSX", "XLS"], "powerpoint-to-pdf": ["PPTX"],
  "html-to-pdf": ["HTML", "HTM"], "txt-to-pdf": ["TXT", "LOG", "MD", "CSV"], "csv-to-pdf": ["CSV"],
  "markdown-to-pdf": ["MD", "MARKDOWN", "TXT"], "ebook-to-pdf": ["EPUB"],
  "images-to-pdf": ["JPG", "PNG", "WebP"], "handwriting-to-pdf": ["PDF", "PNG", "JPG", "WebP"],
  "thumbmark-generator": ["PNG", "JPG", "WebP"], "audio-to-pdf": ["MP3", "WAV", "M4A", "OGG", "FLAC", "WebM", "AAC", "Opus"],
  "latex-resume": ["JSON", "TeX"], "p2p-share": ["Any file"],
  "gst-invoice": [], "pos-billing": [], "scan-to-pdf": ["JPG", "PNG", "WebP"], "text-to-handwriting": [], whiteboard: [], "create-pdf": [],
};

export function toolRuntime(id: string) {
  const capability = toolCapability(id);
  const peer = id === "p2p-share" || id === "whiteboard";
  const requirements: Record<string, string> = {
    "scan-to-pdf": "Photo upload in modern browsers; live camera requires a secure browser context and camera permission",
    "pdf-to-audio": "Speech synthesis with a device voice",
    "audio-to-pdf": "Speech recognition or supported audio upload with a Gemini key",
    protect: "Web Crypto in a secure browser context",
    "p2p-share": "WebRTC with an accessible peer", whiteboard: "WebRTC for shared boards",
    ocr: "WebAssembly, Web Workers and access to OCR language data",
  };
  return {
    supportedFileTypes: inputTypes[id] ?? ["PDF"],
    processingMethod: id === "ai-summarizer" ? "local browser with optional external service" : peer ? "peer-to-peer" : capability?.external ? "external service" : "local browser",
    implementationStatus: id === "pdf-to-pdfa" ? "archival preparation only" : id === "ai-summarizer" ? "local summary with optional service" : capability?.external ? "connection dependent" : capability ? "implemented with limits" : "implemented",
    browserCompatibility: requirements[id] ?? "Modern browser; see the testing report for verified coverage",
  };
}
