"use client";

import { useState } from "react";
import { RotateCw, RotateCcw, Loader2, FileText, CheckSquare, Square, RefreshCw } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { PageThumbnailGrid } from "@/components/pdf/PageThumbnailGrid";
import { rotatePdf, PageRotationMap } from "@/lib/pdf/rotate";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function RotatePdfPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);

  const [rotations, setRotations] = useState<PageRotationMap>({});
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    const f = files[0];

    try {
      const buffer = await f.arrayBuffer();
      const uint8 = new Uint8Array(buffer);
      const info = await getPdfInfo(uint8);

      setFile({
        name: f.name,
        size: f.size,
        bytes: uint8,
        pageCount: info.pageCount,
      });
      setSelectedPages(Array.from({ length: info.pageCount }, (_, i) => i));
      setRotations({});
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "File error"}`);
    }
  };

  const handleToggleSelectPage = (pageIdx: number) => {
    setSelectedPages((prev) =>
      prev.includes(pageIdx) ? prev.filter((p) => p !== pageIdx) : [...prev, pageIdx]
    );
  };

  const handleSelectAll = () => {
    if (!file) return;
    if (selectedPages.length === file.pageCount) {
      setSelectedPages([]);
    } else {
      setSelectedPages(Array.from({ length: file.pageCount }, (_, i) => i));
    }
  };

  const rotateSinglePage = (pageIdx: number) => {
    setRotations((prev) => ({
      ...prev,
      [pageIdx]: ((prev[pageIdx] || 0) + 90) % 360,
    }));
  };

  const rotateSelected = (degreesToAdd: number) => {
    if (!file) return;
    setRotations((prev) => {
      const updated = { ...prev };
      for (const pageIdx of selectedPages) {
        updated[pageIdx] = ((updated[pageIdx] || 0) + degreesToAdd + 360) % 360;
      }
      return updated;
    });
  };

  const handleApplyRotation = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const bytes = await rotatePdf(file.bytes, rotations);
      setResultBytes(bytes);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to rotate PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setRotations({});
    setSelectedPages([]);
    setResultBytes(null);
    setErrorMessage(null);
  };

  const handleDownload = (customFilename?: string) => {
    if (resultBytes) {
      downloadBytes(resultBytes, customFilename || (file ? `rotated-${file.name}` : "rotated.pdf"));
    }
  };

  const rotatedCount = Object.values(rotations).filter((deg) => deg % 360 !== 0).length;

  return (
    <ToolPageLayout
      toolId="rotate"
      toolName="Rotate PDF"
      description="Permanently adjust page orientation by 90°, 180°, or 270° locally in your browser."
    >
      {resultBytes ? (
        <ResultCard
          filename={file ? `rotated-${file.name}` : "rotated.pdf"}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          notes="Orientation saved successfully into a newly generated document."
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF file here"
          subtitle="or browse to select a document to rotate"
          onFilesSelected={handleFileSelected}
        />
      ) : (
        <div className="space-y-4">
          {/* Compact Top File & Stats Row */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">{file.name}</p>
                  <p className="text-[11px] text-muted-foreground">{formatFileSize(file.size)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="shrink-0 text-xs font-medium text-muted-foreground hover:text-destructive"
              >
                Change file
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-border bg-surface px-4 py-2.5 text-center">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Pages</p>
                <p className="font-mono text-sm font-bold text-foreground">{file.pageCount}</p>
              </div>
              <div className="rounded-2xl border border-border bg-surface px-4 py-2.5 text-center">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Selected</p>
                <p className="font-mono text-sm font-bold text-foreground">{selectedPages.length}</p>
              </div>
              <div className="rounded-2xl border border-border bg-surface px-4 py-2.5 text-center">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Rotated</p>
                <p className="font-mono text-sm font-bold text-primary">{rotatedCount}</p>
              </div>
            </div>
          </div>

          {/* Toolbar Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle/50 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-subtle"
              >
                {selectedPages.length === file.pageCount ? (
                  <>
                    <Square className="h-3.5 w-3.5" />
                    <span>Deselect all</span>
                  </>
                ) : (
                  <>
                    <CheckSquare className="h-3.5 w-3.5" />
                    <span>Select all</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => rotateSelected(-90)}
                disabled={selectedPages.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-subtle disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>90° Left</span>
              </button>
              <button
                type="button"
                onClick={() => rotateSelected(90)}
                disabled={selectedPages.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-subtle disabled:opacity-40"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>90° Right</span>
              </button>
              <button
                type="button"
                onClick={() => rotateSelected(180)}
                disabled={selectedPages.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-subtle disabled:opacity-40"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>180°</span>
              </button>
              {rotatedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setRotations({})}
                  className="inline-flex items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleApplyRotation}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition hover:brightness-95 disabled:opacity-50"
            >
              {isProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCw className="h-3.5 w-3.5" />}
              <span>{isProcessing ? "Saving…" : "Save & Download"}</span>
            </button>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4">
            <PageThumbnailGrid
              pdfBytes={file.bytes}
              pageCount={file.pageCount}
              rotations={rotations}
              selectedPages={selectedPages}
              onToggleSelect={handleToggleSelectPage}
              onRotatePage={rotateSinglePage}
              selectable={true}
              rotatable={true}
            />
          </div>

          {errorMessage && (
            <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
              {errorMessage}
            </div>
          )}
        </div>
      )}
    </ToolPageLayout>
  );
}
