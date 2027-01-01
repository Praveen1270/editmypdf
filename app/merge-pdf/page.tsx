"use client";

import { useState, useRef, useEffect } from "react";
import { ArrowUp, ArrowDown, Trash2, Loader2, Files, ArrowRight, Maximize2 } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import type { MergeSourceFile } from "@/lib/pdf/merge";
import { runPageJob } from "@/lib/pdf/page-job";
import { trackExport } from "@/lib/export-analytics";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

interface ExtendedMergeFile extends MergeSourceFile {
  firstPageLabel?: string;
}

export default function MergePdfPage() {
  const [files, setFiles] = useState<ExtendedMergeFile[]>([]);
  const [normalizeSize, setNormalizeSize] = useState<"original" | "a4" | "letter">("original");
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [outputFilename, setOutputFilename] = useState("merged.pdf");

  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);

  const handleFilesSelected = async (newFiles: File[]) => {
    setErrorMessage(null);
    if ([...files, ...newFiles].reduce((total, f) => total + f.size, 0) > 150 * 1048576) {
      setErrorMessage("The combined files exceed the 150 MB local limit.");
      return;
    }
    const addedItems: ExtendedMergeFile[] = [];

    for (const f of newFiles) {
      try {
        const buffer = await f.arrayBuffer();
        const uint8 = new Uint8Array(buffer);
        const { PDFDocument } = await import("pdf-lib");
        const doc = await PDFDocument.load(uint8);
        const count = doc.getPageCount();
        if (!count) throw new Error("The file contains no pages.");
        const { width, height } = doc.getPage(0).getSize();
        const dimLabel = `${Math.round(width)}×${Math.round(height)}`;

        addedItems.push({
          id: Math.random().toString(36).substring(2, 9),
          name: f.name,
          bytes: uint8,
          size: f.size,
          pageCount: count,
          firstPageLabel: dimLabel,
        });
      } catch (err: any) {
        setErrorMessage(`Failed to read "${f.name}": ${err?.message || "File error"}`);
      }
    }

    setFiles((prev) => [...prev, ...addedItems]);
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const moveUp = (index: number) => {
    if (index === 0) return;
    setFiles((prev) => {
      const copy = [...prev];
      const temp = copy[index - 1];
      copy[index - 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
  };

  const moveDown = (index: number) => {
    if (index === files.length - 1) return;
    setFiles((prev) => {
      const copy = [...prev];
      const temp = copy[index + 1];
      copy[index + 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
  };

  const distinctDims = new Set(files.map((f) => f.firstPageLabel).filter(Boolean));
  const hasSizeMismatch = files.length > 1 && distinctDims.size > 1;

  const handleMerge = async () => {
    if (files.length < 2) {
      setErrorMessage("Please add at least 2 PDF files to merge.");
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    const controller = new AbortController();
    job.current = controller;
    try {
      const merged = await runPageJob({ kind: "merge", size: normalizeSize, files: files.map(({ name, bytes }) => ({ name, bytes })) }, controller.signal, setProgress);
      setResultBytes(merged);
    } catch (error) {
      if (!controller.signal.aborted) setErrorMessage(error instanceof Error ? error.message : "Could not merge these PDFs.");
    } finally {
      job.current = null;
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setResultBytes(null);
    setErrorMessage(null);
    setNormalizeSize("original");
  };

  const handleDownload = (customFilename?: string) => {
    if (resultBytes) {
      downloadBytes(resultBytes, customFilename || outputFilename || "merged.pdf");
      trackExport("merge");
    }
  };

  const totalPages = files.reduce((acc, f) => acc + f.pageCount, 0);

  return (
    <ToolPageLayout
      toolId="merge"
      toolName="Merge PDF"
      description="Combine multiple PDF files into one document in any order, with optional uniform A4 or Letter sizing."
    >
      {resultBytes ? (
        <ResultCard
          filename={outputFilename || "merged.pdf"}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          notes={`Combined ${files.length} documents (${totalPages} total pages) into one PDF.`}
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : files.length === 0 ? (
        <>
        <DropZone
          accept=".pdf"
          multiple={true}
          title="Drop your PDF files here"
          subtitle="Select multiple PDFs up to 150 MB combined"
          onFilesSelected={handleFilesSelected}
        />
        {errorMessage && <p role="alert" className="mt-3 text-sm text-destructive">{errorMessage}</p>}
        </>
      ) : (
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 space-y-4">
            <fieldset disabled={isProcessing} className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Files to combine ({files.length} files · {totalPages} pages)
                </h2>
                <p className="text-xs text-muted-foreground">
                  Arrange documents top to bottom before merging.
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-medium text-muted-foreground hover:text-destructive"
              >
                Clear all
              </button>
            </div>

            {/* Mismatched size helper banner matching ihatepdf.cv */}
            {(hasSizeMismatch || normalizeSize !== "original") && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle/60 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-foreground">
                  <Maximize2 className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    {normalizeSize === "original"
                      ? "Page sizes differ across uploaded PDFs."
                      : `Pages will be unified to ${normalizeSize.toUpperCase()} before merge.`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {(["original", "a4", "letter"] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setNormalizeSize(sz)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold uppercase transition ${
                        normalizeSize === sz
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                      }`}
                    >
                      {sz === "original" ? "Keep original" : `Make all ${sz.toUpperCase()}`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              {files.map((file, idx) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/30 px-3.5 py-2.5 text-sm transition hover:border-foreground/30"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold text-muted-foreground border border-border">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                        <p translate="no" className="truncate text-xs font-semibold text-foreground">{file.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatFileSize(file.size)} · {file.pageCount} {file.pageCount === 1 ? "page" : "pages"}
                        {file.firstPageLabel ? ` · ${file.firstPageLabel} pt` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveUp(idx)}
                      disabled={idx === 0}
                      title="Move up"
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveDown(idx)}
                      disabled={idx === files.length - 1}
                      title="Move down"
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFile(file.id)}
                      title="Remove file"
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <DropZone
              accept=".pdf"
              multiple={true}
              disabled={isProcessing}
              title="Add more PDFs"
              subtitle="Add files up to 150 MB combined"
              onFilesSelected={handleFilesSelected}
            />

            </fieldset>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div className="flex items-center gap-2">
                <label htmlFor="merge-output-name" className="text-xs font-medium text-muted-foreground">Output name</label>
                <input
                  type="text"
                  id="merge-output-name"
                  disabled={isProcessing}
                  value={outputFilename}
                  onChange={(e) => setOutputFilename(e.target.value)}
                  className="h-8 w-full min-w-0 max-w-44 rounded-lg border border-border bg-surface-subtle/50 px-2.5 text-xs text-foreground"
                />
              </div>

              {isProcessing && <button type="button" className="rounded-lg border border-border px-3 text-sm" onClick={() => job.current?.abort()}>Cancel</button>}
              <button
                type="button"
                onClick={handleMerge}
                disabled={isProcessing || files.length < 2}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-xs transition hover:brightness-95 disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      Merging… {progress ? `(${progress.current}/${progress.total})` : ""}
                    </span>
                  </>
                ) : (
                  <>
                    <Files className="h-4 w-4" />
                    <span>Merge {files.length} PDFs</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            {errorMessage && (
              <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                {errorMessage}
              </div>
            )}
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
