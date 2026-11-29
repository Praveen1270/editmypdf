import { PDFDocument, concatTransformationMatrix, pushGraphicsState, popGraphicsState } from "pdf-lib";
import { embedVisiblePage, drawVisiblePage } from "./page-geometry";
export type FlipAxis = "horizontal" | "vertical" | "both";
export async function flipPdf(pdfBytes: Uint8Array, axis: FlipAxis, pageIndices?: number[]): Promise<Uint8Array> {
  if (!["horizontal", "vertical", "both"].includes(axis)) throw new Error("Choose a valid mirror direction.");
  const src = await PDFDocument.load(pdfBytes), out = await PDFDocument.create();
  const selected = new Set(pageIndices?.length ? pageIndices : src.getPageIndices());
  if ([...selected].some(i => !Number.isInteger(i) || i < 0 || i >= src.getPageCount())) throw new Error("Selected pages must be within the document.");
  for (let i = 0; i < src.getPageCount(); i++) {
    if (!selected.has(i)) { const [p] = await out.copyPages(src,[i]); out.addPage(p); continue; }
    const source = await embedVisiblePage(out, src.getPage(i)), page = out.addPage([source.width, source.height]);
    const sx = axis === "vertical" ? 1 : -1, sy = axis === "horizontal" ? 1 : -1;
    page.pushOperators(pushGraphicsState(), concatTransformationMatrix(sx, 0, 0, sy, sx < 0 ? source.width : 0, sy < 0 ? source.height : 0));
    drawVisiblePage(page, source, 0, 0, 1); page.pushOperators(popGraphicsState());
  }
  return out.save({ useObjectStreams: true });
}
