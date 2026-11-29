"use client";

import { useEffect, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { getPdfjs } from "@/lib/pdf/pdf-loader";

export const PREVIEW_BATCH = 12;

// Only the visible group of pages gets canvas and JPEG memory.
export function usePageThumbnails(bytes: Uint8Array | undefined, visible: number[]) {
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [images, setImages] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const indexes = Array.from(new Set(visible)).sort((a, b) => a - b).join(",");

  useEffect(() => {
    let disposed = false;
    let task: ReturnType<typeof import("pdfjs-dist").getDocument> | undefined;
    setDocument(null);
    setError("");
    if (bytes) {
      void getPdfjs().then(async pdfjs => {
        if (disposed) return;
        task = pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false });
        const doc = await task.promise;
        if (!disposed) setDocument(doc);
      }).catch(() => { if (!disposed) setError("Page previews could not be loaded."); });
    }
    return () => { disposed = true; if (task) void task.destroy().catch(() => {}); };
  }, [bytes]);

  useEffect(() => {
    let disposed = false;
    let active: import("pdfjs-dist/types/src/display/api").RenderTask | undefined;
    setImages({});
    if (document && indexes) {
      const doc = document;
      async function render() {
        for (const index of indexes.split(",").map(Number)) {
          if (disposed) return;
          const page = await doc.getPage(index + 1);
          if (disposed) return;
          const bounds = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: Math.min(1, 300 / Math.max(bounds.width, bounds.height)) });
          const canvas = window.document.createElement("canvas");
          canvas.width = Math.max(1, Math.ceil(viewport.width));
          canvas.height = Math.max(1, Math.ceil(viewport.height));
          try {
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("Canvas unavailable");
            active = page.render({ canvasContext: ctx, viewport });
            await active.promise;
            if (disposed) return;
            const image = canvas.toDataURL("image/jpeg", 0.8);
            setImages(current => ({ ...current, [index]: image }));
          } finally {
            page.cleanup();
            canvas.width = canvas.height = 0;
          }
        }
      }
      void render().catch(() => { if (!disposed) setError("Some page previews could not be drawn."); });
    }
    return () => { disposed = true; active?.cancel(); };
  }, [document, indexes]);
  return { images, error };
}
