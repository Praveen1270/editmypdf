"use client";

import React, { useEffect, useState } from "react";
import { RotateCw, Check, Loader2 } from "lucide-react";
import { usePageThumbnails, PREVIEW_BATCH } from "./usePageThumbnails";
import { PageBatchNav } from "./PageBatchNav";

interface PageThumbnailGridProps {
  pdfBytes: Uint8Array;
  pageCount: number;
  rotations?: Record<number, number>; // pageIndex -> rotation angle
  selectedPages?: number[]; // list of selected 0-indexed page indices
  onToggleSelect?: (pageIndex: number) => void;
  onRotatePage?: (pageIndex: number) => void;
  selectable?: boolean;
  rotatable?: boolean;
}

export function PageThumbnailGrid({
  pdfBytes,
  pageCount,
  rotations = {},
  selectedPages = [],
  onToggleSelect,
  onRotatePage,
  selectable = false,
  rotatable = false,
}: PageThumbnailGridProps) {
  const [offset, setOffset] = useState(0);
  useEffect(() => setOffset(0), [pdfBytes]);
  const start = Math.min(offset, Math.max(0, Math.floor((pageCount - 1) / PREVIEW_BATCH) * PREVIEW_BATCH));
  const indices = Array.from({ length: Math.min(PREVIEW_BATCH, pageCount - start) }, (_, i) => start + i);
  const { images: thumbnails, error } = usePageThumbnails(pdfBytes, indices);

  return (
    <div>
    <PageBatchNav start={start} count={pageCount} change={setOffset} />
    {error && <p role="alert" className="mb-2 text-sm text-muted-foreground">{error}</p>}
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {indices.map(pageIdx => (
        <ThumbnailItem
          key={pageIdx}
          pageIndex={pageIdx}
          thumbnailUrl={thumbnails[pageIdx]}
          rotation={rotations[pageIdx] || 0}
          isSelected={selectedPages.includes(pageIdx)}
          onToggleSelect={onToggleSelect ? () => onToggleSelect(pageIdx) : undefined}
          onRotate={onRotatePage ? () => onRotatePage(pageIdx) : undefined}
          selectable={selectable}
          rotatable={rotatable}
        />
      ))}
    </div>
    </div>
  );
}

function ThumbnailItem({
  pageIndex,
  thumbnailUrl,
  rotation,
  isSelected,
  onToggleSelect,
  onRotate,
  selectable,
  rotatable,
}: {
  pageIndex: number;
  thumbnailUrl?: string;
  rotation: number;
  isSelected: boolean;
  onToggleSelect?: () => void;
  onRotate?: () => void;
  selectable: boolean;
  rotatable: boolean;
}) {
  return (
    <div
      className={`group relative flex flex-col items-center rounded-xl border p-2 transition-all duration-150 ${
        selectable ? "cursor-pointer" : ""
      } ${
        isSelected
          ? "border-primary bg-accent ring-2 ring-primary"
          : "border-border bg-card hover:border-primary"
      }`}
    >
      <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-lg bg-muted shadow-inner">
        {thumbnailUrl ? (
          <div
            style={{ transform: `rotate(${rotation}deg)` }}
            className="flex h-full w-full items-center justify-center transition-transform duration-200 p-1"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbnailUrl}
              alt={`Page ${pageIndex + 1}`}
              className="max-h-full max-w-full object-contain pointer-events-none select-none rounded shadow-xs"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 p-4 text-zinc-400">
            <Loader2 className="h-5 w-5 animate-spin text-foreground stroke-[2]" />
            <span className="text-[10px] font-mono font-medium text-muted-foreground">
              #{pageIndex + 1}
            </span>
          </div>
        )}

        {selectable && (
          <button type="button" onClick={onToggleSelect} aria-pressed={isSelected} aria-label={`Select page ${pageIndex + 1}`} className="absolute inset-0 rounded-lg focus-visible:ring-2 focus-visible:ring-ring">
          <span
            className={`absolute top-2 left-2 flex h-5 w-5 items-center justify-center rounded-full border text-white transition-colors ${
              isSelected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-white/90 dark:bg-zinc-900/90 text-transparent"
            }`}
          >
            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
          </span>
          </button>
        )}

        {rotatable && onRotate && (
          <button
            type="button"
            title="Rotate this page 90°"
            aria-label={`Rotate page ${pageIndex + 1} 90 degrees`}
            onClick={(e) => {
              e.stopPropagation();
              onRotate();
            }}
            className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-lg bg-card text-foreground shadow-xs hover:bg-accent border border-border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RotateCw className="h-3.5 w-3.5 stroke-[2]" />
          </button>
        )}
      </div>

      <div className="mt-2 flex w-full items-center justify-between px-1 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">Page {pageIndex + 1}</span>
        {rotation > 0 && <span className="font-mono text-[10px] text-zinc-500 font-bold">{rotation}°</span>}
      </div>
    </div>
  );
}
