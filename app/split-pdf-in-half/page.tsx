"use client";

import { useState } from "react";
import { AlertCircle, FileText, Loader2, Scissors } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { splitPdfInHalf } from "@/lib/pdf/split-advanced";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

type HalfMode = "slice-vertical" | "slice-horizontal" | "midpoint";

export default function SplitPdfInHalfPage() {
  const [file, setFile] = useState<{ name: string; size: number; bytes: Uint8Array; pageCount: number } | null>(null);
  const [mode, setMode] = useState<HalfMode>("slice-vertical");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{ type: "pdf" | "zip"; bytes: Uint8Array; filename: string; notes: string } | null>(null);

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
      const out = await splitPdfInHalf(file.bytes, mode, file.name);
      setResult(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to split PDF in half.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="split-in-half"
      toolName="Split PDF in Half"
      description="Cut a PDF into two files at the midpoint, or slice every 2-up spread page down the middle."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {result ? (
        <ResultCard
          filename={result.filename}
          filesize={result.bytes.byteLength}
          pdfBytes={result.type === "pdf" ? result.bytes : null}
          fileExtension={result.type === "zip" ? ".zip" : ".pdf"}
          notes={result.notes}
          onDownload={(n) =>
            downloadBytes(
              result.bytes,
              n || result.filename,
              result.type === "zip" ? "application/zip" : "application/pdf"
            )
          }
          onReset={reset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF here"
          subtitle="Slice 2-up book scans down the middle or cut a PDF in two"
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
                  {formatFileSize(file.size)} · {file.pageCount} page(s)
                </p>
              </div>
            </div>
            <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-destructive">
              Change file
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setMode("slice-vertical")}
              className={`rounded-xl border p-4 text-left transition ${
                mode === "slice-vertical" ? "border-primary bg-primary/5" : "border-border bg-surface"
              }`}
            >
              <p className="text-sm font-semibold text-foreground">Slice Vertically (Left / Right)</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Cuts every 2-up spread page down the center into two crisp pages.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode("slice-horizontal")}
              className={`rounded-xl border p-4 text-left transition ${
                mode === "slice-horizontal" ? "border-primary bg-primary/5" : "border-border bg-surface"
              }`}
            >
              <p className="text-sm font-semibold text-foreground">Slice Horizontally (Top / Bottom)</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Cuts every page across the horizontal midline into top and bottom pages.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode("midpoint")}
              className={`rounded-xl border p-4 text-left transition ${
                mode === "midpoint" ? "border-primary bg-primary/5" : "border-border bg-surface"
              }`}
            >
              <p className="text-sm font-semibold text-foreground">Cut Document in Two</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Splits page count cleanly in half into two separate PDFs in a ZIP.
              </p>
            </button>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleRun}
            className="primary-button w-full"
          >
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scissors className="h-4 w-4" />}
            <span>Split PDF in Half</span>
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
