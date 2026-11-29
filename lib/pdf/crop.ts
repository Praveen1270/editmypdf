import { PDFDocument } from "pdf-lib";

export interface CropMargins {
  top: number; // in points
  bottom: number;
  left: number;
  right: number;
}

export interface CropOptions {
  margins: CropMargins;
  pageIndices?: number[]; // if omitted, applies to all pages
}

/**
 * Adjusts page viewing boundary (CropBox) by trimming specified margins.
 */
export async function cropPdf(
  pdfBytes: Uint8Array,
  options: CropOptions
): Promise<Uint8Array> {
  const { margins, pageIndices } = options;
  if (Object.values(margins).some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error("Crop margins must be finite, non-negative numbers.");
  }

  const doc = await PDFDocument.load(pdfBytes);
  const totalPages = doc.getPageCount();

  const targetIndices =
    pageIndices && pageIndices.length > 0
      ? pageIndices
      : Array.from({ length: totalPages }, (_, i) => i);

  for (const idx of targetIndices) {
    if (idx < 0 || idx >= totalPages) continue;
    const page = doc.getPage(idx);
    // Trim the currently visible box, including its offset in PDF coordinates.
    const { x, y, width, height } = page.getCropBox();
    const angle = ((page.getRotation().angle % 360) + 360) % 360;
    const { top, bottom, left, right } = angle === 90
      ? { left: margins.top, right: margins.bottom, top: margins.left, bottom: margins.right }
      : angle === 180
      ? { left: margins.right, right: margins.left, top: margins.bottom, bottom: margins.top }
      : angle === 270
      ? { left: margins.bottom, right: margins.top, top: margins.right, bottom: margins.left }
      : margins;

    if (left + right >= width) {
      throw new Error(
        `Horizontal crop margins (${left + right} pt) exceed page width (${Math.round(width)} pt) on page ${idx + 1}.`
      );
    }
    if (top + bottom >= height) {
      throw new Error(
        `Vertical crop margins (${top + bottom} pt) exceed page height (${Math.round(height)} pt) on page ${idx + 1}.`
      );
    }

    const cropX = x + left;
    const cropY = y + bottom;
    const cropWidth = width - left - right;
    const cropHeight = height - top - bottom;

    page.setCropBox(cropX, cropY, cropWidth, cropHeight);
  }

  return await doc.save({ useObjectStreams: true });
}
