import { PDFDocument, rgb } from "pdf-lib";
import { createTextLayout, TextStyle } from "./text-layout";
export interface TxtToPdfOptions {
  pageSize?: "a4" | "letter"; fontFamily?: "sans" | "serif" | "mono";
  fontSize?: number; marginPt?: number; lineHeightMultiplier?: number; showLineNumbers?: boolean;
}
export async function txtToPdf(text: string, options: TxtToPdfOptions = {}): Promise<Uint8Array> {
  const { pageSize = "a4", fontSize = 11, marginPt = 48, lineHeightMultiplier = 1.45, showLineNumbers = false } = options;
  const dims = { a4: [595.28, 841.89], letter: [612, 792] }[pageSize];
  if (!dims || !Number.isFinite(fontSize) || fontSize < 1 || fontSize > 72 || !Number.isFinite(marginPt) || marginPt < 0 || !Number.isFinite(lineHeightMultiplier) || lineHeightMultiplier < 1 || lineHeightMultiplier > 5) throw new Error("Choose a valid page size, font size (1–72), margin, and line spacing (1–5).");
  const [w, h] = dims;
  const gutter = showLineNumbers ? Math.max(34, String(text.split("\n").length).length * fontSize) : 0;
  const width = w - marginPt * 2 - gutter, lineHeight = fontSize * lineHeightMultiplier;
  if (width < fontSize * 2 || h - marginPt * 2 < lineHeight) throw new Error("Margins leave no printable text area.");
  const doc = await PDFDocument.create(), layout = await createTextLayout(doc, text);
  const style: TextStyle = options.fontFamily === "mono" ? "mono" : options.fontFamily === "serif" ? "serif" : "normal";
  let page = doc.addPage([w, h]), y = h - marginPt;
  const rawLines = text.replace(/\r\n?/g, "\n").split("\n");
  for (let n = 0; n < rawLines.length; n++) {
    const lines = layout.wrap(rawLines[n], width, fontSize, style);
    for (let i = 0; i < lines.length; i++) {
      if (y - lineHeight < marginPt) { page = doc.addPage([w, h]); y = h - marginPt; }
      if (showLineNumbers && i === 0) layout.draw(page, String(n + 1), marginPt, y - fontSize, Math.max(1, fontSize - 2), "normal", rgb(.5, .5, .5));
      layout.draw(page, lines[i], marginPt + gutter, y - fontSize, fontSize, style); y -= lineHeight;
    }
  }
  return doc.save({ useObjectStreams: true });
}
