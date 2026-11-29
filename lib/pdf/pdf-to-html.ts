import { getPdfJs } from "./pdf-loader";
export interface PdfToHtmlOptions { mode?: "positioned" | "reflowable"; includeImages?: boolean; title?: string; }
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export async function convertPdfToHtml(pdfBytes: Uint8Array, options: PdfToHtmlOptions = {}): Promise<string> {
  const { mode = "positioned", title = "Converted Document", includeImages = false } = options;
  const pdfjs = await getPdfJs(), doc = await pdfjs.getDocument({ data: pdfBytes.slice() }).promise;
  try {
    let body = "";
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p), viewport = page.getViewport({ scale: 1 }), content = await page.getTextContent();
      const items = content.items.filter((i: any) => i.transform && typeof i.str === "string") as any[];
      body += mode === "positioned" ? `<section class="page positioned" data-page="${p}" style="width:${viewport.width}px;height:${viewport.height}px">` : `<section class="page" data-page="${p}">`;
      if (includeImages) {
        const canvas = document.createElement("canvas"); canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        try {
          const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas unavailable");
          await page.render({ canvasContext: ctx, viewport, background: "white" }).promise;
          body += `<img class="page-image" alt="Page ${p}" src="${canvas.toDataURL("image/png")}">`;
        } finally { canvas.width = 0; canvas.height = 0; }
      }
      if (mode === "positioned") {
        for (const item of items) {
          const tx = pdfjs.Util.transform(viewport.transform, item.transform), size = Math.hypot(tx[2],tx[3]) || 12;
          const ascent = content.styles[item.fontName]?.ascent ?? .8, angle = Math.atan2(tx[1],tx[0]);
          body += `<span style="position:absolute;left:${tx[4].toFixed(2)}px;top:${(tx[5]-size*ascent).toFixed(2)}px;font-size:${size.toFixed(2)}px;white-space:pre;transform-origin:0 0;transform:rotate(${angle}rad);${includeImages ? "color:transparent;" : ""}">${escapeHtml(item.str)}</span>`;
        }
      } else {
        const transformed = items.map(i => ({text:i.str,tx:pdfjs.Util.transform(viewport.transform,i.transform)})).sort((a,b)=>Math.abs(a.tx[5]-b.tx[5])>3?a.tx[5]-b.tx[5]:a.tx[4]-b.tx[4]);
        let lastY: number | undefined, line = "";
        for (const item of transformed) {
          if (lastY !== undefined && Math.abs(item.tx[5]-lastY)>3) { body += `<p>${escapeHtml(line.trim())}</p>`; line=""; }
          line += item.text + " "; lastY=item.tx[5];
        }
        if (line.trim()) body += `<p>${escapeHtml(line.trim())}</p>`;
      }
      body += "</section>\n"; page.cleanup();
    }
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><style>body{font-family:system-ui,sans-serif;margin:24px;color:#222;line-height:1.5}.page{margin:0 auto 32px;max-width:100%}.positioned{position:relative;max-width:none;overflow:hidden;border:1px solid #ccc}.page-image{display:block;width:100%;height:auto}.positioned .page-image{position:absolute;inset:0;height:100%}p{margin:0 0 8px}@media print{.page{break-after:page;border:0}}</style></head><body>${body}</body></html>`;
  } finally { await doc.destroy(); }
}
