import { getPdfJs } from "./pdf-loader";

export interface PdfToPptxOptions {
  includeNotes?: boolean;
}

export async function pdfToPptx(pdfBytes: Uint8Array, options: PdfToPptxOptions = {}): Promise<Uint8Array> {
  const pdfjs = await getPdfJs();
  const doc = await pdfjs.getDocument({ data: pdfBytes.slice() }).promise;
  try {
    const mod = await import("pptxgenjs");
    const PptxGenJS = mod.default || mod;
    const pptx = new PptxGenJS();
    const first = (await doc.getPage(1)).getViewport({ scale: 1 });
    const slideW = 10, slideH = first.height / first.width * slideW;
    pptx.defineLayout({ name: "PDF", width: slideW, height: slideH }); pptx.layout = "PDF";
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n), viewport = page.getViewport({ scale: 1 });
      const slide = pptx.addSlide(); slide.background = { color: "FFFFFF" };
      const content = await page.getTextContent();
      const items = content.items.filter((i: any) => i.transform && typeof i.str === "string" && i.str.trim()) as any[];
      const scale = Math.min(slideW / viewport.width, slideH / viewport.height);
      const offX = (slideW - viewport.width * scale) / 2, offY = (slideH - viewport.height * scale) / 2;
      if (!items.length) {
        const canvas = document.createElement("canvas"); const renderViewport = page.getViewport({ scale: 1.5 });
        canvas.width = Math.ceil(renderViewport.width); canvas.height = Math.ceil(renderViewport.height);
        try {
          const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas is unavailable.");
          await page.render({ canvasContext: ctx, viewport: renderViewport, background: "white" }).promise;
          slide.addImage({ data: canvas.toDataURL("image/png"), x: offX, y: offY, w: viewport.width * scale, h: viewport.height * scale });
        } finally { canvas.width = 0; canvas.height = 0; }
      }
      for (const item of items) {
        const tx = pdfjs.Util.transform(viewport.transform, item.transform);
        const size = Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || 12;
        const fontStyle = content.styles[item.fontName];
        const ascent = fontStyle?.ascent ?? .8;
        const x = offX + tx[4] * scale, y = offY + (tx[5] - size * ascent) * scale;
        slide.addText(item.str, { x, y, w: Math.max(.1, Math.min(slideW - x, item.width * scale + .15)), h: Math.max(.1, size * scale * 1.5), fontSize: Math.max(1, size * scale * 72), margin: 0, breakLine: false, color: "000000", rotate: Math.atan2(tx[1], tx[0]) * 180 / Math.PI });
      }
      if (options.includeNotes) slide.addNotes(items.map(i => i.str).join(" "));
      page.cleanup();
    }
    const output = await pptx.write({ outputType: "uint8array" });
    if (output instanceof Uint8Array) return output;
    if (output instanceof ArrayBuffer) return new Uint8Array(output);
    if (typeof Blob !== "undefined" && output instanceof Blob) {
      return new Uint8Array(await output.arrayBuffer());
    }
    throw new Error("PowerPoint export did not return a binary file.");
  } finally {
    await doc.destroy();
  }
}
