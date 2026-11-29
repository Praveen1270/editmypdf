import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface TableRenderOptions {
  title?: string;
  pageSize?: "a4" | "letter";
  orientation?: "portrait" | "landscape";
  fitToWidth?: boolean;
  repeatHeader?: boolean;
  gridlines?: boolean;
  fontSize?: number;
  hasHeader?: boolean;
}

const PAGE_SIZES = { a4: { w: 595.28, h: 841.89 }, letter: { w: 612, h: 792 } };

/** Render complete cells, continuing tall rows across pages without truncating content. */
export async function renderTableToPdf(rows: string[][], options: TableRenderOptions = {}): Promise<Uint8Array> {
  const { title, pageSize = "a4", orientation = "portrait", repeatHeader = true,
    gridlines = true, fontSize = 9, hasHeader = true } = options;
  if (!Number.isFinite(fontSize) || fontSize < 1 || fontSize > 72) throw new Error("Font size must be between 1 and 72 points.");
  const colCount = rows.reduce((max, row) => Math.max(max, row.length), 0);
  if (!colCount) throw new Error("Table is empty.");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const base = PAGE_SIZES[pageSize];
  let pw = base.w, ph = base.h;
  if (orientation === "landscape") [pw, ph] = [ph, pw];
  const margin = 40, usableW = pw - 2 * margin, lineHeight = fontSize + 3, padding = 3;
  const weights = Array.from({ length: colCount }, (_, c) => {
    let weight = 4;
    for (const row of rows) weight = Math.max(weight, Math.min(30, String(row[c] ?? "").length));
    return weight;
  });
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const minWidth = Math.min(30, usableW / colCount);
  const widths = weights.map(weight => minWidth + (usableW - minWidth * colCount) * weight / weightSum);
  if (widths.some(width => width <= padding * 2 + fontSize)) throw new Error("Too many columns to fit legibly. Select fewer columns or use landscape orientation.");
  const clean = (text: string) => Array.from(text).map(char => {
    if (char === "\n" || char === "\r" || char === "\t") return char;
    try { font.encodeText(char); return char; } catch { return "?"; }
  }).join("");
  const wrap = (text: string, width: number, face: typeof font): string[] => {
    const lines: string[] = [];
    for (const paragraph of clean(text).replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n")) {
      let line = "";
      for (const char of paragraph) {
        if (line && face.widthOfTextAtSize(line + char, fontSize) > width) { lines.push(line); line = ""; }
        line += char;
      }
      lines.push(line);
    }
    return lines;
  };
  const prepare = (row: string[], face: typeof font) => widths.map((width, c) => wrap(String(row[c] ?? ""), width - padding * 2, face));
  const header = hasHeader ? prepare(rows[0], bold) : null;
  let page = doc.addPage([pw, ph]);
  let y = ph - margin;
  const drawChunk = (cells: string[][], offset: number, count: number, face: typeof font, isHeader: boolean) => {
    const height = count * lineHeight + padding * 2;
    let x = margin;
    if (isHeader) page.drawRectangle({ x, y: y - height, width: usableW, height, color: rgb(.88, .88, .88) });
    for (let c = 0; c < colCount; c++) {
      for (let n = 0; n < count; n++) {
        const text = cells[c][offset + n];
        if (text) page.drawText(text, { x: x + padding, y: y - padding - fontSize - n * lineHeight, size: fontSize, font: face });
      }
      if (gridlines) page.drawRectangle({ x, y: y - height, width: widths[c], height, borderColor: rgb(.7, .7, .7), borderWidth: .5 });
      x += widths[c];
    }
    y -= height;
  };
  const headerLines = header ? Math.max(...header.map(cell => cell.length)) : 0;
  const canRepeatHeader = header && headerLines * lineHeight + padding * 2 < (ph - margin * 2) / 2;
  const newPage = (withHeader: boolean) => {
    page = doc.addPage([pw, ph]); y = ph - margin;
    if (withHeader && repeatHeader && canRepeatHeader) drawChunk(header, 0, headerLines, bold, true);
  };
  if (title) {
    for (const line of wrap(title, usableW, bold)) {
      if (y < margin + lineHeight) newPage(false);
      page.drawText(line, { x: margin, y: y - fontSize, size: fontSize, font: bold }); y -= lineHeight;
    }
    y -= padding * 2;
  }
  for (let r = 0; r < rows.length; r++) {
    const isHeader = hasHeader && r === 0;
    const cells = isHeader ? header! : prepare(rows[r], font);
    const count = Math.max(...cells.map(cell => cell.length));
    const fullHeight = count * lineHeight + padding * 2;
    if (fullHeight <= ph - margin * 2 && y - fullHeight < margin && y < ph - margin) newPage(!isHeader);
    let offset = 0;
    while (offset < count) {
      const available = Math.floor((y - margin - padding * 2) / lineHeight);
      if (available < 1) { newPage(!isHeader); continue; }
      const chunk = Math.min(available, count - offset);
      drawChunk(cells, offset, chunk, isHeader ? bold : font, isHeader);
      offset += chunk;
      if (offset < count) newPage(!isHeader);
    }
  }
  return doc.save({ useObjectStreams: true });
}
