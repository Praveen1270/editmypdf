import { PDFDocument } from "pdf-lib";
import { getPdfJs } from "./pdf-loader";

export type CompressionPreset = "low" | "recommended" | "high";

export interface CompressResult {
  bytes: Uint8Array;
  originalSize: number;
  compressedSize: number;
  reductionPercentage: number;
  notes: string;
}

export async function compressPDF(
  pdfBytes: Uint8Array,
  preset: CompressionPreset,
  onProgress?: (current: number, total: number) => void,
  signal?: AbortSignal
): Promise<CompressResult> {
  signal?.throwIfAborted();
  const originalSize = pdfBytes.byteLength;

  if (preset === "low") {
    // Structural optimization & object streams
    const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
    // Remove unnecessary metadata or compact streams
    doc.setTitle("");
    doc.setAuthor("");
    doc.setSubject("");
    doc.setKeywords([]);
    doc.setProducer("EditMyPDF");
    doc.setCreator("EditMyPDF");

    const compressed = await doc.save({
      useObjectStreams: true,
      addDefaultPage: false,
    });

    signal?.throwIfAborted();
    const compressedSize = compressed.byteLength;
    if (compressedSize < originalSize) {
      const reductionPercentage = Math.round(((originalSize - compressedSize) / originalSize) * 100);
      return {
        bytes: compressed,
        originalSize,
        compressedSize,
        reductionPercentage,
        notes: "Lossless structural & stream compression applied. Vector and text content completely preserved.",
      };
    } else {
      return {
        bytes: pdfBytes,
        originalSize,
        compressedSize: originalSize,
        reductionPercentage: 0,
        notes: "This document is already structurally minimal. No lossless reduction was possible.",
      };
    }
  }

  // Recommended or High preset: intelligent rasterization & recompression
  // Recommended = 1.5x scale (~108-150 DPI), 0.75 JPEG quality
  // High = 1.0x scale (~72-100 DPI), 0.55 JPEG quality
  const scale = preset === "recommended" ? 1.5 : 1.0;
  const quality = preset === "recommended" ? 0.75 : 0.55;

  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice(), isEvalSupported: false });
  const canvas = document.createElement("canvas");
  const stop = () => { void task.destroy().catch(() => {}); };
  signal?.addEventListener("abort", stop, { once: true });
  const newDoc = await PDFDocument.create();
  try {
    signal?.throwIfAborted();
    const source = await task.promise;
    for (let i = 1; i <= source.numPages; i++) {
      signal?.throwIfAborted();
      onProgress?.(i, source.numPages);
      const input = await source.getPage(i);
      const viewport = input.getViewport({ scale });
      if (viewport.width * viewport.height > 16_000_000 || Math.max(viewport.width, viewport.height) > 16384) {
        throw new Error("Page is too large to render. Use lossless compression.");
      }
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");
      await input.render({ canvasContext: ctx, viewport, background: "white" }).promise;
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(value => value ? resolve(value) : reject(new Error("Could not encode page.")), "image/jpeg", quality));
      signal?.throwIfAborted();
      const image = await newDoc.embedJpg(await blob.arrayBuffer());
      const size = input.getViewport({ scale: 1 });
      const output = newDoc.addPage([size.width, size.height]);
      output.drawImage(image, { x: 0, y: 0, width: size.width, height: size.height });
      input.cleanup();
    }
  } finally {
    signal?.removeEventListener("abort", stop);
    canvas.width = canvas.height = 0;
    await task.destroy();
  }
  signal?.throwIfAborted();
  const compressed = await newDoc.save({ useObjectStreams: true });
  const compressedSize = compressed.byteLength;

  if (compressedSize < originalSize) {
    const reductionPercentage = Math.round(((originalSize - compressedSize) / originalSize) * 100);
    return {
      bytes: compressed,
      originalSize,
      compressedSize,
      reductionPercentage,
      notes:
        preset === "recommended"
          ? "Re-encoded at 108 DPI (75% JPEG quality). Pages become images; selectable text, links and form fields are not preserved."
          : "Re-encoded at 72 DPI (55% JPEG quality). Pages become images; selectable text, links and form fields are not preserved.",
    };
  } else {
    // If re-rasterization produced a larger file (e.g., small text-only PDF), keep original
    return {
      bytes: pdfBytes,
      originalSize,
      compressedSize: originalSize,
      reductionPercentage: 0,
      notes: "The original file is already more compact than re-encoded imagery. The original file was preserved.",
    };
  }
}
