import { PDFDocument } from "pdf-lib";
import { inVisiblePage } from "./page-geometry";

export interface SignPdfOptions {
  pageIndex?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export async function signPdf(
  pdfBytes: Uint8Array,
  signatureImageBytes: Uint8Array,
  imageType: "png" | "jpg",
  options: SignPdfOptions = {}
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes);
  const page = doc.getPage(options.pageIndex ?? 0);
  const img =
    imageType === "png"
      ? await doc.embedPng(signatureImageBytes)
      : await doc.embedJpg(signatureImageBytes);
  inVisiblePage(page, ({ width: pageW, height: pageH }) => {
  const w = options.width ?? Math.min(150, pageW);
  const h = options.height ?? (img.height * (w / img.width));
  const x = options.x ?? pageW / 2 - w / 2;
  const y = options.y ?? pageH / 2 - h / 2;
  if (![w, h, x, y].every(Number.isFinite) || w <= 0 || h <= 0) throw new Error("Signature dimensions must be positive and coordinates finite.");
  page.drawImage(img, { x, y, width: w, height: h });
  });
  return doc.save();
}
