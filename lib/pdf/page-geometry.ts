import { PDFDocument, PDFPage, degrees, concatTransformationMatrix, pushGraphicsState, popGraphicsState } from "pdf-lib";

/** Coordinates of the visible page, after CropBox and /Rotate are applied. */
export function visiblePageGeometry(page: PDFPage) {
  const crop = page.getCropBox(), media = page.getMediaBox();
  const x = Math.max(crop.x, media.x), y = Math.max(crop.y, media.y);
  const width = Math.min(crop.x + crop.width, media.x + media.width) - x;
  const height = Math.min(crop.y + crop.height, media.y + media.height) - y;
  if (width <= 0 || height <= 0) throw new Error("The page has no visible area.");
  const rotation = ((page.getRotation().angle % 360) + 360) % 360;
  return { x, y, rawWidth: width, rawHeight: height, rotation,
    width: rotation % 180 ? height : width, height: rotation % 180 ? width : height };
}

export async function embedVisiblePage(doc: PDFDocument, page: PDFPage) {
  const g = visiblePageGeometry(page);
  // Empty pages have no content stream, which pdf-lib cannot embed.
  if (!page.node.Contents()) page.pushOperators(pushGraphicsState(), popGraphicsState());
  const embedded = await doc.embedPage(page, { left: g.x, bottom: g.y, right: g.x + g.rawWidth, top: g.y + g.rawHeight });
  return { ...g, embedded };
}

export function drawVisiblePage(target: PDFPage, source: Awaited<ReturnType<typeof embedVisiblePage>>, x: number, y: number, scale: number) {
  const dx = source.rotation === 180 || source.rotation === 270 ? source.width : 0;
  const dy = source.rotation === 90 || source.rotation === 180 ? source.height : 0;
  target.drawPage(source.embedded, { x: x + dx * scale, y: y + dy * scale, xScale: scale, yScale: scale, rotate: degrees(-source.rotation) });
}

/** Draw additions upright in visible page coordinates without changing source content. */
export function inVisiblePage(page: PDFPage, draw: (size: { width: number; height: number }) => void) {
  const g = visiblePageGeometry(page);
  const matrix: [number, number, number, number, number, number] = g.rotation === 90 ? [0, 1, -1, 0, g.x + g.rawWidth, g.y]
    : g.rotation === 180 ? [-1, 0, 0, -1, g.x + g.rawWidth, g.y + g.rawHeight]
    : g.rotation === 270 ? [0, -1, 1, 0, g.x, g.y + g.rawHeight] : [1, 0, 0, 1, g.x, g.y];
  page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...matrix));
  try { draw(g); } finally { page.pushOperators(popGraphicsState()); }
}
