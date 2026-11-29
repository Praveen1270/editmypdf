// Capability labels describe implementation, not complete test coverage.
export function toolCapability(id: string): { label: string; detail: string; external?: boolean } | null {
  if (id === "pdf-to-pdfa") return { label: "Archival preparation", detail: "Adds archival metadata and an output intent. PDF/A conformance requires independent validation; local structural checks do not certify compliance." };
  if (id === "translate-pdf") return { label: "Online translation", detail: "Extracted text is sent to MyMemory, or Google Gemini when you supply a key. Select the source language for MyMemory.", external: true };
  if (id === "audio-to-pdf") return { label: "Transcription service", detail: "Uploaded audio is sent to Google Gemini when you transcribe with a key. Microphone recognition may use your browser vendor’s speech service.", external: true };
  if (id === "pdf-to-audio") return { label: "Read aloud", detail: "Reads selectable text with browser speech voices. Audio-file export is not included; voice availability depends on your device." };
  if (id === "ai-summarizer") return { label: "Local summary · optional Gemini", detail: "Local summarization runs on your device. Choosing Gemini sends extracted text to Google using your key.", external: true };
  if (id === "chat-with-pdf") return { label: "Requires Gemini key", detail: "When you run this tool, extracted document text is sent to Google Gemini using your API key.", external: true };
  if (id === "p2p-share" || id === "whiteboard") return { label: "Connection required", detail: "A network connection and another peer are required. Shared content is sent to the connected browser.", external: true };
  if (id === "powerpoint-to-pdf") return { label: "Text-only conversion", detail: "Exports slide text. Images, charts, animations and the original slide layout are not preserved." };
  if (id === "pdf-to-powerpoint") return { label: "Editable text export", detail: "Converts the PDF text layer to editable slides. Images and complex page layouts are not reproduced." };
  if (["word-to-pdf", "html-to-pdf", "create-pdf", "ebook-to-pdf"].includes(id)) return { label: "Basic layout", detail: "Preserves supported text formatting. Complex layouts, images and unsupported characters may not reproduce faithfully; review the output." };
  if (id === "ocr") return { label: "Language download", detail: "Recognition runs on your device. The first run downloads the OCR engine and language data; accuracy depends on scan quality." };
  return null;
}
