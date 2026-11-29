import { PDFDocument, rgb } from "pdf-lib";
import { embedVisiblePage, drawVisiblePage } from "./page-geometry";

export interface NupOptions {
  cols: number;
  rows: number;
  sheetSize?: "a4" | "letter";
  orientation?: "auto" | "portrait" | "landscape";
  marginPt?: number;
  gapPt?: number;
  drawBorder?: boolean;
}

const SHEET_DIMS = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
};

/**
 * Places multiple PDF pages onto a single sheet (N-up imposition) using vector XObjects.
 */
export async function imposeNupPdf(
  pdfBytes: Uint8Array,
  options: NupOptions
): Promise<{ bytes: Uint8Array; outputPages: number }> {
  if (![options.cols, options.rows].every(n => Number.isInteger(n) && n >= 1 && n <= 8)) throw new Error("Rows and columns must be whole numbers between 1 and 8.");
  if ([options.marginPt ?? 20, options.gapPt ?? 10].some(n => !Number.isFinite(n) || n < 0)) throw new Error("Margins and gaps must be finite, non-negative numbers.");
  const cols = Math.max(1, Math.min(8, Math.floor(options.cols)));
  const rows = Math.max(1, Math.min(8, Math.floor(options.rows)));
  const sheetSize = options.sheetSize || "a4";
  const orientation = options.orientation || "auto";
  const margin = Math.max(0, options.marginPt ?? 20);
  const gap = Math.max(0, options.gapPt ?? 10);
  const drawBorder = options.drawBorder ?? false;

  const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
  const totalPages = srcDoc.getPageCount();
  const perSheet = cols * rows;

  const base = SHEET_DIMS[sheetSize];
  const isLandscape =
    orientation === "landscape" ||
    (orientation === "auto" && cols > rows);
  const sheetW = isLandscape ? base.h : base.w;
  const sheetH = isLandscape ? base.w : base.h;

  const usableW = sheetW - margin * 2 - gap * (cols - 1);
  const usableH = sheetH - margin * 2 - gap * (rows - 1);
  if (usableW <= 0 || usableH <= 0) throw new Error("Margins and gaps leave no printable area.");
  const cellW = usableW / cols;
  const cellH = usableH / rows;

  const outDoc = await PDFDocument.create();
  const srcPages = srcDoc.getPages();
  const embeddedPages = [];
  for (const page of srcPages) embeddedPages.push(await embedVisiblePage(outDoc, page));

  for (let start = 0; start < totalPages; start += perSheet) {
    const outPage = outDoc.addPage([sheetW, sheetH]);
    for (let slot = 0; slot < perSheet; slot++) {
      const idx = start + slot;
      if (idx >= totalPages) break;

      const embedded = embeddedPages[idx];
      const col = slot % cols;
      const row = Math.floor(slot / cols);

      const cellX = margin + col * (cellW + gap);
      const cellY = sheetH - margin - (row + 1) * cellH - row * gap;

      const scale = Math.min(cellW / embedded.width, cellH / embedded.height);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;
      const drawX = cellX + (cellW - drawW) / 2;
      const drawY = cellY + (cellH - drawH) / 2;

      drawVisiblePage(outPage, embedded, drawX, drawY, scale);

      if (drawBorder) {
        outPage.drawRectangle({
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
          borderColor: rgb(0.75, 0.75, 0.75),
          borderWidth: 0.6,
        });
      }
    }
  }

  const bytes = await outDoc.save({ useObjectStreams: true });
  return { bytes, outputPages: outDoc.getPageCount() };
}
