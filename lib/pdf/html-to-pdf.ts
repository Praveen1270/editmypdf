import { PDFDocument, rgb } from "pdf-lib";
import { createTextLayout, TextStyle } from "./text-layout";

export interface HtmlToPdfOptions {
  pageSize?: "a4" | "letter"; fontSize?: number; margin?: number; title?: string;
}
const PAGE = { a4: { w: 595.28, h: 841.89 }, letter: { w: 612, h: 792 } };

/** Semantic HTML export. Embedded PNG/JPEG images are supported; remote content is never fetched. */
export async function htmlToPdf(html: string, options: HtmlToPdfOptions = {}): Promise<Uint8Array> {
  const { pageSize = "a4", fontSize = 11, margin = 50 } = options;
  const base = PAGE[pageSize];
  if (!base || !Number.isFinite(fontSize) || fontSize < 1 || fontSize > 72 || !Number.isFinite(margin) || margin < 0 || margin * 2 + fontSize * 2 >= Math.min(base.w, base.h)) throw new Error("Choose valid page dimensions, font size (1–72), and printable margins.");
  const dom = new DOMParser().parseFromString(html, "text/html");
  dom.querySelectorAll("script,style,noscript,iframe,object,template").forEach(el => el.remove());
  const doc = await PDFDocument.create();
  if (options.title) doc.setTitle(options.title);
  const layout = await createTextLayout(doc, dom.body.textContent || "");
  const { w, h } = base, usableW = w - margin * 2;
  let page = doc.addPage([w, h]), y = h - margin;
  const newPage = () => { page = doc.addPage([w, h]); y = h - margin; };
  const ensure = (height: number) => { if (y - height < margin) newPage(); };
  const text = (value: string, size = fontSize, style: TextStyle = "normal", indent = 0) => {
    for (const line of layout.wrap(value, usableW - indent, size, style)) {
      ensure(size + 4); layout.draw(page, line, margin + indent, y - size, size, style); y -= size + 4;
    }
  };
  const inline = (el: Node, size: number, style: TextStyle, indent: number) => {
    let x = margin + indent;
    const emit = (node: Node, face: TextStyle) => {
      if (node.nodeType === Node.TEXT_NODE) {
        for (const token of (node.textContent || "").replace(/\s+/g, " ").split(/(\s+)/).filter(Boolean)) {
          const chunks = layout.wrap(token, usableW - indent, size, face);
          for (let i = 0; i < chunks.length; i++) {
            const chunk = chunks[i], width = layout.measure(chunk, size, face);
            if (i || (x > margin + indent && x + width > w - margin)) { y -= size + 4; x = margin + indent; }
            if (x === margin + indent && !chunk.trim()) continue;
            ensure(size + 4); layout.draw(page, chunk, x, y - size, size, face); x += width;
          }
        }
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const tag = (node as Element).tagName.toLowerCase();
      if (tag === "br") { y -= size + 4; x = margin + indent; return; }
      const next = /^(strong|b)$/.test(tag) ? "bold" : /^(em|i)$/.test(tag) ? "italic" : tag === "code" ? "mono" : face;
      node.childNodes.forEach(child => emit(child, next));
    };
    emit(el, style); y -= size + 8;
  };
  const table = (el: Element, indent: number) => {
    const rows = Array.from(el.querySelectorAll("tr")).filter(tr => tr.closest("table") === el).map(tr => Array.from(tr.children).filter(td => /^(TH|TD)$/.test(td.tagName)).map(td => td.textContent || ""));
    const cols = Math.max(0, ...rows.map(r => r.length));
    if (!cols) return;
    const cellW = (usableW - indent) / cols, padding = 4, lh = fontSize + 4;
    if (cellW <= padding * 2 + fontSize) throw new Error("This table has too many columns to fit. Reduce the font size or column count.");
    const isHeader = !!el.querySelector("tr")?.querySelector("th");
    const prepared = rows.map((row, r) => Array.from({ length: cols }, (_, c) => layout.wrap(row[c] || "", cellW - padding * 2, fontSize, r === 0 && isHeader ? "bold" : "normal")));
    const headerCount = Math.max(...prepared[0].map(c => c.length));
    const canRepeat = isHeader && headerCount * lh + padding * 2 < (h - margin * 2) / 2;
    const chunk = (cells: string[][], offset: number, count: number, header: boolean) => {
      const height = count * lh + padding * 2;
      for (let c = 0; c < cols; c++) {
        const x = margin + indent + c * cellW;
        page.drawRectangle({ x, y: y - height, width: cellW, height, borderWidth: .5, borderColor: rgb(.7, .7, .7), ...(header ? { color: rgb(.92, .92, .92) } : {}) });
        for (let n = 0; n < count; n++) layout.draw(page, cells[c][offset + n] || "", x + padding, y - padding - fontSize - n * lh, fontSize, header ? "bold" : "normal");
      }
      y -= height;
    };
    const continuePage = (header: boolean) => { newPage(); if (!header && canRepeat) chunk(prepared[0], 0, headerCount, true); };
    for (let r = 0; r < prepared.length; r++) {
      const cells = prepared[r], count = Math.max(...cells.map(c => c.length)), header = r === 0 && isHeader;
      const height = count * lh + padding * 2;
      if (height <= h - margin * 2 && y - height < margin && y < h - margin) continuePage(header);
      let offset = 0;
      while (offset < count) {
        const available = Math.floor((y - margin - padding * 2) / lh);
        if (available < 1) { continuePage(header); continue; }
        const n = Math.min(available, count - offset); chunk(cells, offset, n, header); offset += n;
        if (offset < count) continuePage(header);
      }
    }
    y -= 8;
  };
  const walk = async (node: Node, indent = 0): Promise<void> => {
    if (node.nodeType === Node.TEXT_NODE) { if (node.textContent?.trim()) text(node.textContent.trim(), fontSize, "normal", indent); return; }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element, tag = el.tagName.toLowerCase();
    if ((el as HTMLElement).style?.display === "none" || el.hasAttribute("hidden")) return;
    if (/^h[1-6]$/.test(tag)) { y -= 4; text(el.textContent || "", Math.max(fontSize, 22 - Number(tag[1]) * 2), "bold", indent); y -= 4; return; }
    if (tag === "p") { inline(el, fontSize, "normal", indent); for (const image of Array.from(el.querySelectorAll("img"))) await walk(image, indent); return; }
    if (tag === "pre") { text(el.textContent || "", Math.max(1, fontSize - 1), "mono", indent); y -= 6; return; }
    if (tag === "table") { table(el, indent); return; }
    if (tag === "ul" || tag === "ol") {
      let n = Number(el.getAttribute("start") || 1);
      for (const li of Array.from(el.children)) { if (li.tagName !== "LI") continue; text((tag === "ol" ? `${n++}. ` : "• ") + (li.textContent || ""), fontSize, "normal", indent + 12); y -= 2; }
      return;
    }
    if (tag === "blockquote") { for (const child of Array.from(el.childNodes)) await walk(child, indent + 12); return; }
    if (tag === "br") { y -= fontSize + 4; return; }
    if (tag === "hr") { ensure(12); page.drawLine({ start: { x: margin + indent, y }, end: { x: w - margin, y }, color: rgb(.7, .7, .7), thickness: .5 }); y -= 12; return; }
    if (tag === "img") {
      const src = el.getAttribute("src") || "";
      if (/^data:image\/(png|jpe?g);base64,/i.test(src)) {
        const bytes = Uint8Array.from(atob(src.split(",")[1]), c => c.charCodeAt(0));
        const image = /^data:image\/png/i.test(src) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        const scale = Math.min(1, (usableW - indent) / image.width, (h - margin * 2) / image.height);
        const iw = image.width * scale, ih = image.height * scale; ensure(ih); page.drawImage(image, { x: margin + indent, y: y - ih, width: iw, height: ih }); y -= ih + 8;
      } else if (el.getAttribute("alt")) text(`[Image: ${el.getAttribute("alt")}]`, fontSize, "italic", indent);
      return;
    }
    for (const child of Array.from(el.childNodes)) await walk(child, indent);
  };
  for (const child of Array.from(dom.body.childNodes)) await walk(child);
  return doc.save({ useObjectStreams: true });
}
