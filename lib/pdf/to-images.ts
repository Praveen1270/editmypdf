import JSZip from "jszip";
import { getPdfJs } from "./pdf-loader";
import { parsePageRangeString } from "./split";
export interface ConvertedImagePage { pageNumber: number; blob: Blob; dataUrl: string; filename: string; width: number; height: number; }
export interface ConvertToImagesOptions { format: "png" | "jpeg"; scale: number; quality: number; rangeStr?: string; signal?: AbortSignal; }
export async function convertPdfToImages(pdfBytes: Uint8Array, baseFilename: string, options: ConvertToImagesOptions, onProgress?: (current: number, total: number) => void): Promise<ConvertedImagePage[]> {
  if (!["png", "jpeg"].includes(options.format) || !Number.isFinite(options.scale) || options.scale <= 0 || options.scale > 1200 / 72 || !Number.isFinite(options.quality) || options.quality < 0 || options.quality > 1) throw new Error("Choose a supported image format, resolution, and quality between 0 and 1.");
  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await task.promise, results: ConvertedImagePage[] = [];
  try {
    const indices = options.rangeStr?.trim() ? parsePageRangeString(options.rangeStr, doc.numPages) : Array.from({ length: doc.numPages }, (_, i) => i);
    for (let i = 0; i < indices.length; i++) {
      options.signal?.throwIfAborted();
      const page = await doc.getPage(indices[i] + 1), viewport = page.getViewport({ scale: options.scale });
      const canvas = document.createElement("canvas"); canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
      if (canvas.width * canvas.height > 64_000_000) throw new Error("This page is too large at the selected resolution. Choose a lower DPI.");
      try {
        const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas is unavailable.");
        const render = page.render({ canvasContext: ctx, viewport, background: "white" });
        const abort = () => render.cancel(); options.signal?.addEventListener("abort", abort, { once: true });
        try { await render.promise; } finally { options.signal?.removeEventListener("abort", abort); }
        options.signal?.throwIfAborted();
        const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("Could not export this page as an image.")), options.format === "png" ? "image/png" : "image/jpeg", options.quality));
        const pageNumber = indices[i] + 1;
        results.push({ pageNumber, blob, dataUrl: URL.createObjectURL(blob), filename: `${baseFilename.replace(/\.pdf$/i, "")}-page-${pageNumber}.${options.format === "png" ? "png" : "jpg"}`, width: canvas.width, height: canvas.height });
        onProgress?.(i + 1, indices.length);
      } finally { canvas.width = 0; canvas.height = 0; page.cleanup(); }
    }
    return results;
  } catch (error) { results.forEach(r => URL.revokeObjectURL(r.dataUrl)); throw error; }
  finally { await doc.destroy(); }
}
export async function createImagesZip(images: ConvertedImagePage[], zipFilename: string): Promise<{ bytes: Uint8Array; filename: string }> {
  const zip = new JSZip();
  for (const img of images) zip.file(img.filename, await img.blob.arrayBuffer());
  return { bytes: await zip.generateAsync({ type: "uint8array" }), filename: zipFilename };
}
