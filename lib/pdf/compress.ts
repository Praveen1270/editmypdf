import { PDFDocument } from "pdf-lib";
import { renderPageToImageBlob, getPdfInfo } from "./pdf-loader";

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
  onProgress?: (current: number, total: number) => void
): Promise<CompressResult> {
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

  const info = await getPdfInfo(pdfBytes);
  const totalPages = info.pageCount;

  const newDoc = await PDFDocument.create();

  for (let i = 1; i <= totalPages; i++) {
    onProgress?.(i, totalPages);
    const blob = await renderPageToImageBlob(pdfBytes, i, scale, "image/jpeg", quality);
    const arrayBuffer = await blob.arrayBuffer();
    const jpgBytes = new Uint8Array(arrayBuffer);
    const embeddedImg = await newDoc.embedJpg(jpgBytes);

    // Create page matching image aspect ratio
    const page = newDoc.addPage([embeddedImg.width / scale, embeddedImg.height / scale]);
    page.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: embeddedImg.width / scale,
      height: embeddedImg.height / scale,
    });
  }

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
