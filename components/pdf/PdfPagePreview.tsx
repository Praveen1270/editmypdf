"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { renderPageToCanvas } from "@/lib/pdf/pdf-loader";

interface PdfPagePreviewProps {
  pdfBytes: Uint8Array;
  pageCount: number;
  pageIndex: number;
  onPageChange?: (nextIndex: number) => void;
  title?: string;
  children?: React.ReactNode;
}

/**
 * Renders an interactive, scaled live canvas of a PDF page with an exact-fit overlay stage
 * so tools like Watermark, Page Numbers, and Headers & Footers can preview live changes over the real page.
 */
export function PdfPagePreview({
  pdfBytes,
  pageCount,
  pageIndex,
  onPageChange,
  title = "Live Preview",
  children,
}: PdfPagePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(true);
  const [error, setError] = useState("");
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 420, h: 594 });

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas || !pdfBytes) return;

    const pageNum = Math.max(1, Math.min(pageCount, pageIndex + 1));
    setRendering(true);
    setError("");
    const buffer = document.createElement("canvas");
    renderPageToCanvas(pdfBytes, pageNum, buffer, 1.0)
      .then((res) => {
        if (cancelled) return;
        canvas.width = buffer.width;
        canvas.height = buffer.height;
        canvas.getContext("2d")?.drawImage(buffer, 0, 0);
        setDims({ w: res.width, h: res.height });
      })
      .catch(() => {
        if (!cancelled) setError("Preview unavailable for this page.");
      })
      .finally(() => {
        buffer.width = 0; buffer.height = 0;
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pdfBytes, pageIndex, pageCount]);

  const safeIdx = Math.max(0, Math.min(pageCount - 1, pageIndex));

  return (
    <div className="flex flex-col rounded-2xl border border-border bg-surface overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="text-xs font-semibold text-foreground">{title}</span>
        {pageCount > 1 && onPageChange ? (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <button
              type="button"
              disabled={safeIdx <= 0}
              onClick={() => onPageChange(safeIdx - 1)}
              aria-label="Previous preview page"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-surface-subtle hover:text-foreground disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[44px] text-center font-mono text-[11px] tabular-nums text-foreground">
              {safeIdx + 1} / {pageCount}
            </span>
            <button
              type="button"
              disabled={safeIdx >= pageCount - 1}
              onClick={() => onPageChange(safeIdx + 1)}
              aria-label="Next preview page"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-surface-subtle hover:text-foreground disabled:opacity-35"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <span className="font-mono text-[11px] text-muted-foreground">
            Page {safeIdx + 1} of {pageCount}
          </span>
        )}
      </div>

      <div className="flex flex-1 items-center justify-center bg-surface-subtle/60 p-5 sm:p-6 min-h-[380px]">
        <div
          className="relative w-full max-w-[380px] overflow-hidden rounded-lg border border-border bg-white shadow-sm"
          style={{ aspectRatio: `${dims.w} / ${dims.h}` }}
        >
          <canvas ref={canvasRef} className="block h-full w-full" />
          {error && <p role="status" className="absolute inset-0 grid place-items-center bg-background p-4 text-sm">{error}</p>}
          {rendering && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/75">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {!error && !rendering && children}
          </div>
        </div>
      </div>
    </div>
  );
}
