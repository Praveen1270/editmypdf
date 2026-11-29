"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, FileText, Layers, Loader2, Trash2, AlertCircle } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { alternateMixPdfs } from "@/lib/pdf/alternate-mix";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

interface MixItem {
  id: string;
  name: string;
  size: number;
  pageCount: number;
  bytes: Uint8Array;
}

export default function AlternateMixPdfPage() {
  const [files, setFiles] = useState<MixItem[]>([]);
  const [reverseEvenFiles, setReverseEvenFiles] = useState(false);
  const [pagesPerStep, setPagesPerStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; totalPages: number } | null>(null);

  const handleFiles = async (incoming: File[]) => {
    setErrorMessage(null);
    const items: MixItem[] = [];
    for (const f of incoming) {
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const info = await getPdfInfo(bytes);
        items.push({
          id: Math.random().toString(36).slice(2, 9),
          name: f.name,
          size: f.size,
          pageCount: info.pageCount,
          bytes,
        });
      } catch (err: any) {
        setErrorMessage(`Could not read "${f.name}": ${err?.message || "Invalid PDF"}`);
      }
    }
    setFiles((prev) => [...prev, ...items]);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= files.length) return;
    setFiles((prev) => {
      const copy = [...prev];
      [copy[idx], copy[next]] = [copy[next], copy[idx]];
      return copy;
    });
  };

  const handleRun = async () => {
    if (files.length < 2) {
      setErrorMessage("Add at least 2 PDF files to interleave.");
      return;
    }
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const out = await alternateMixPdfs(
        files.map((f) => ({ name: f.name, bytes: f.bytes })),
        { reverseEvenFiles, pagesPerStep },
        (current, total) => setProgress({ current, total })
      );
      setResult(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to interleave PDFs.");
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="alternate-mix"
      toolName="Alternate & Mix PDF"
      description="Interleave the pages of two or more PDFs, one page from each in turn."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {result ? (
        <ResultCard
          filename="mixed-document.pdf"
          filesize={result.bytes.byteLength}
          pdfBytes={result.bytes}
          notes={`Interleaved ${files.length} files into ${result.totalPages} pages.`}
          onDownload={(name) => downloadBytes(result.bytes, name || "mixed-document.pdf")}
          onReset={handleReset}
        />
      ) : files.length === 0 ? (
        <DropZone
          accept=".pdf"
          multiple
          title="Drop 2 or more PDFs to interleave"
          subtitle="Great for combining odd and even double-sided scans"
          onFilesSelected={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Input Documents ({files.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Pages are pulled round-robin from top to bottom.
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-muted-foreground hover:text-destructive"
            >
              Clear all
            </button>
          </div>

          <div className="space-y-2">
            {files.map((file, idx) => (
              <div
                key={file.id}
                className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/50 px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {idx + 1}
                  </span>
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)} · {file.pageCount} pages
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0} className="p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30" aria-label="Move up">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => move(idx, 1)} disabled={idx === files.length - 1} className="p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30" aria-label="Move down">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => setFiles((prev) => prev.filter((f) => f.id !== file.id))} className="p-1.5 text-muted-foreground hover:text-destructive" aria-label="Remove">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <DropZone
            accept=".pdf"
            multiple
            title="Add more PDFs"
            subtitle="Drop another PDF to include in the mix"
            onFilesSelected={handleFiles}
          />

          <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-border bg-surface-subtle/40 p-4">
            <label className="flex items-start gap-2.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={reverseEvenFiles}
                onChange={(e) => setReverseEvenFiles(e.target.checked)}
                className="mt-0.5 rounded border-border"
              />
              <span>
                <strong className="block text-foreground">Reverse even-numbered files (2nd, 4th…)</strong>
                <span className="text-muted-foreground">Enable if back-side pages were scanned in reverse order.</span>
              </span>
            </label>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Pages taken per turn
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={pagesPerStep}
                onChange={(e) => setPagesPerStep(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-28 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={isProcessing || files.length < 2}
            onClick={handleRun}
            className="primary-button w-full"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Mixing pages{progress ? ` (${progress.current}/${progress.total})` : "…"}</span>
              </>
            ) : (
              <>
                <Layers className="h-4 w-4" />
                <span>Alternate &amp; Mix PDFs</span>
              </>
            )}
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
