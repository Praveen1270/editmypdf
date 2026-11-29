"use client";

import { useState } from "react";
import { AlertCircle, FileText, Loader2, Scissors } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { SizePartResult, splitPdfBySize } from "@/lib/pdf/split-advanced";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function SplitPdfBySizePage() {
  const [file, setFile] = useState<{ name: string; size: number; bytes: Uint8Array; pageCount: number } | null>(null);
  const [limitMb, setLimitMb] = useState(5);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{ zipBytes: Uint8Array; parts: SizePartResult[] } | null>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResult(null);
    const f = files[0];
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const info = await getPdfInfo(bytes);
      setFile({ name: f.name, size: f.size, bytes, pageCount: info.pageCount });
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "Invalid PDF"}`);
    }
  };

  const handleRun = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const maxBytes = Math.max(0.1, limitMb) * 1024 * 1024;
      const res = await splitPdfBySize(file.bytes, maxBytes, file.name, (c, t) =>
        setProgress({ current: c, total: t })
      );
      setResult(res);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to split PDF by size.");
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="split-by-size"
      toolName="Split PDF by Size"
      description="Break a large PDF into parts that each stay under your chosen file size limit."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {result && file ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-surface-subtle/50 p-4 space-y-2">
            <p className="text-xs font-semibold text-foreground">
              Generated {result.parts.length} parts (Limit: {limitMb} MB):
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {result.parts.map((part) => (
                <div key={part.filename} className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2 text-xs">
                  <span className="truncate font-medium text-foreground">{part.filename}</span>
                  <span className="text-muted-foreground shrink-0 ml-2">
                    pp. {part.pageRange} · {formatFileSize(part.sizeBytes)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <ResultCard
            filename={file.name.replace(/\.pdf$/i, "") + `-under-${limitMb}mb.zip`}
            filesize={result.zipBytes.byteLength}
            fileExtension=".zip"
            notes={`Split into ${result.parts.length} parts targeting <= ${limitMb} MB per part.`}
            onDownload={(n) => downloadBytes(result.zipBytes, n || "split-by-size.zip", "application/zip")}
            onReset={reset}
          />
        </div>
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop a large PDF to split by size"
          subtitle="Keep every output part under portal or email size caps"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)} · {file.pageCount} pages
                </p>
              </div>
            </div>
            <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-destructive">
              Change file
            </button>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-surface-subtle/40 p-4">
            <label className="block text-xs font-semibold text-foreground">
              Maximum size per output PDF (MB)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 5, 10, 20].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLimitMb(preset)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    limitMb === preset
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-muted-foreground"
                  }`}
                >
                  {preset} MB
                </button>
              ))}
              <input
                type="number"
                step="0.5"
                min="0.2"
                value={limitMb}
                onChange={(e) => setLimitMb(Math.max(0.2, parseFloat(e.target.value) || 1))}
                className="w-24 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleRun}
            className="primary-button w-full"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Measuring &amp; splitting{progress ? ` (page ${progress.current}/${progress.total})` : "…"}</span>
              </>
            ) : (
              <>
                <Scissors className="h-4 w-4" />
                <span>Split Under {limitMb} MB</span>
              </>
            )}
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
