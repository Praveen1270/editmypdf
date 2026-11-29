import { PDFDocument, rgb } from "pdf-lib";
import { getPdfJs } from "./pdf-loader";
import Tesseract from "tesseract.js";
import { createTextLayout } from "./text-layout";

export interface OcrOptions {
  language?: string;
  dpi?: number;
  mode?: "searchable-pdf" | "text";
  onProgress?: (current: number, total: number, status?: string) => void;
}

export interface OcrResult {
  text: string;
  bytes?: Uint8Array; // searchable pdf
  confidence?: number;
}

/**
 * OCR a PDF: render pages, recognize text, build a searchable PDF (invisible text layer)
 * or return plain text.
 */
export async function ocrPdf(
  pdfBytes: Uint8Array,
  options: OcrOptions = {}
): Promise<OcrResult> {
  const { language = "eng", dpi = 250, mode = "searchable-pdf", onProgress } = options;

  if (!Number.isFinite(dpi) || dpi < 36 || dpi > 600) throw new Error("Choose OCR resolution between 36 and 600 DPI.");
  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  const srcDoc = await task.promise;
  const totalPages = srcDoc.numPages;

  const canvases = new Set<HTMLCanvasElement>();
  let worker: Awaited<ReturnType<typeof Tesseract.createWorker>> | undefined;
  try {
  worker = await Tesseract.createWorker(language, 1, {
    logger: (m: any) => {
      // progress logging
    },
  });

  let fullText = "";
  let totalConf = 0;
  let wordCount = 0;

  const outDoc = mode === "searchable-pdf" ? await PDFDocument.create() : null;

  // If searchable pdf, we keep original page images. Need to render originals anyway.
  for (let p = 1; p <= totalPages; p++) {
    onProgress?.(p, totalPages, `Rendering page ${p}…`);
    const page = await srcDoc.getPage(p);
    const unscaled = page.getViewport({ scale: 1 });
    const scale = dpi / 72;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas"); canvases.add(canvas);
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    if (canvas.width * canvas.height > 64_000_000) throw new Error("This page is too large for OCR at this resolution. Choose a lower DPI.");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas unavailable");

    // white bg
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx as any, viewport }).promise;

    // Preprocess: grayscale + simple threshold (binarize)
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const g = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
      const v = g > 140 ? 255 : 0;
      data[i] = data[i + 1] = data[i + 2] = v;
    }
    ctx.putImageData(imgData, 0, 0);

    onProgress?.(p, totalPages, `Recognizing page ${p}…`);
    const { data: ocrData } = await worker.recognize(canvas, {}, { text: true, blocks: true });
    const words = ocrData.blocks?.flatMap(block => block.paragraphs.flatMap(paragraph => paragraph.lines.flatMap(line => line.words))) ?? [];
    const pageText = ocrData.text || "";
    fullText += `\n===== Page ${p} =====\n${pageText}\n`;

    for (const w of words) {
      totalConf += w.confidence || 0;
      wordCount++;
    }

    if (mode === "searchable-pdf" && outDoc) {
      // Render original (color) page image for visual fidelity
      const origCanvas = document.createElement("canvas"); canvases.add(origCanvas);
      origCanvas.width = Math.floor(viewport.width);
      origCanvas.height = Math.floor(viewport.height);
      const octx = origCanvas.getContext("2d");
      if (!octx) throw new Error("Canvas unavailable");
      if (octx) {
        octx.fillStyle = "#ffffff";
        octx.fillRect(0, 0, origCanvas.width, origCanvas.height);
        await page.render({ canvasContext: octx as any, viewport }).promise;
      }
      const blob = await new Promise<Blob>((res, rej) =>
        origCanvas.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/jpeg", 0.9)
      );
      const buf = await blob.arrayBuffer();
      const img = await outDoc.embedJpg(new Uint8Array(buf));
      const outPage = outDoc.addPage([unscaled.width, unscaled.height]);
      outPage.drawImage(img, { x: 0, y: 0, width: unscaled.width, height: unscaled.height });

      // Draw invisible text layer positioned by word boxes
      // Scale factor from canvas (dpi) to page points
      const sx = unscaled.width / canvas.width;
      const sy = unscaled.height / canvas.height;
      const layout = await createTextLayout(outDoc, words.map(w => w.text).join(" "));
      for (const w of words) {
        const b = w.bbox;
        const x = b.x0 * sx;
        const y = unscaled.height - b.y1 * sy;
        const wPt = (b.x1 - b.x0) * sx;
        const hPt = (b.y1 - b.y0) * sy;
        const fontSize = Math.max(6, hPt * 0.85);
        const measured = layout.measure(w.text, fontSize);
        const fittedSize = measured > 0 ? Math.min(fontSize, fontSize * wPt / measured) : fontSize;
        layout.draw(outPage, w.text, x, y, Math.max(.1, fittedSize), "normal", rgb(0,0,0), 0);
        void wPt;
      }
    }
  }



  const result: OcrResult = {
    text: fullText.trim(),
    confidence: wordCount ? totalConf / wordCount : 0,
  };

  if (mode === "searchable-pdf" && outDoc) {
    // Strip metadata
    try {
      outDoc.setTitle("");
      outDoc.setAuthor("");
    } catch {
      /* ignore */
    }
    result.bytes = await outDoc.save({ useObjectStreams: true });
  }

  return result;
  } finally {
    for (const canvas of canvases) { canvas.width = 0; canvas.height = 0; }
    try { await worker?.terminate(); } finally { await srcDoc.destroy(); }
  }
}