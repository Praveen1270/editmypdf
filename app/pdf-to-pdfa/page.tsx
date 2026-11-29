"use client";

import { useState } from "react";
import { Archive, AlertCircle, CheckCircle2, FileText, Loader2, ShieldAlert } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { convertToPdfA, PdfaMode, PdfaResult } from "@/lib/pdf/pdf-to-pdfa";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function PdfToPdfaPage() {
  const [file, setFile] = useState<{ name: string; size: number; bytes: Uint8Array; pageCount: number } | null>(null);
  const [mode, setMode] = useState<PdfaMode>("archival-raster");
  const [dpi, setDpi] = useState(200);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<PdfaResult | null>(null);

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

  const handleConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const res = await convertToPdfA(file.bytes, {
        mode,
        dpi,
        title: file.name.replace(/\.pdf$/i, ""),
        onProgress: (current, total) => setProgress({ current, total }),
      });
      setResult(res);
    } catch (err: any) {
      setErrorMessage(err?.message || "Could not prepare archival PDF.");
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleDownload = (customName?: string) => {
    if (!result || !file) return;
    downloadBytes(result.bytes, customName || file.name.replace(/\.pdf$/i, "") + "-archival.pdf", "application/pdf");
  };

  const handleReset = () => {
    setFile(null);
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="pdf-to-pdfa"
      toolName="Prepare PDF for archiving"
      description="Add archival metadata and an sRGB output intent. Validate the downloaded PDF independently before archival submission."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {result && file ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                PDF/A-1b Structural Validation Report
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  result.allPassed
                    ? "bg-success/15 text-success"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }`}
              >
                {result.allPassed ? "Structural checks passed" : "Review Warnings"}
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {result.checks.map((c) => (
                <div
                  key={c.name}
                  className="flex items-start gap-2 rounded-lg border border-border bg-surface p-3 text-xs"
                >
                  {c.passed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success mt-0.5" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  )}
                  <div>
                    <p className="font-semibold text-foreground">{c.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{c.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <ResultCard
            filename={file.name.replace(/\.pdf$/i, "") + "-archival.pdf"}
            filesize={result.bytes.byteLength}
            pdfBytes={result.bytes}
            notes="Archive preparation complete. Independent PDF/A validation is required."
            onDownload={handleDownload}
            onReset={handleReset}
          />
        </div>
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF to archive"
          subtitle="or browse to select a PDF file"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)} · {file.pageCount} page{file.pageCount === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-muted-foreground hover:text-destructive"
            >
              Change file
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode("archival-raster")}
              className={`rounded-xl border p-4 text-left transition ${
                mode === "archival-raster"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-surface hover:border-primary/40"
              }`}
            >
              <p className="text-sm font-semibold text-foreground">Archival Rasterized (Recommended)</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Flattens pages onto opaque RGB canvases with sRGB OutputIntent &amp; XMP pdfaid:1B. Eliminates unembedded fonts and transparency.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode("vector-sanitize")}
              className={`rounded-xl border p-4 text-left transition ${
                mode === "vector-sanitize"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-surface hover:border-primary/40"
              }`}
            >
              <p className="text-sm font-semibold text-foreground">Vector Sanitize + Audit</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Keeps vector text, strips JavaScript/actions/attachments, adds sRGB OutputIntent &amp; XMP, and flags any unembedded fonts.
              </p>
            </button>
          </div>

          {mode === "archival-raster" && (
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Archival Resolution (DPI)
              </label>
              <div className="flex gap-2">
                {[150, 200, 300].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDpi(d)}
                    className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition ${
                      dpi === d
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {d} DPI
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleConvert}
            className="primary-button w-full"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>
                  Preparing archival PDF{progress ? ` (${progress.current}/${progress.total})` : "…"}
                </span>
              </>
            ) : (
              <>
                <Archive className="h-4 w-4" />
                <span>Prepare archival PDF</span>
              </>
            )}
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
