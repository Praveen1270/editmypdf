"use client";

import { useState } from "react";
import { AlertCircle, FileText, FlipHorizontal2, Loader2 } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { FlipAxis, flipPdf } from "@/lib/pdf/flip";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function FlipPdfPage() {
  const [file, setFile] = useState<{ name: string; size: number; bytes: Uint8Array; pageCount: number } | null>(null);
  const [axis, setAxis] = useState<FlipAxis>("horizontal");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResultBytes(null);
    const f = files[0];
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const info = await getPdfInfo(bytes);
      setFile({ name: f.name, size: f.size, bytes, pageCount: info.pageCount });
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "Invalid PDF"}`);
    }
  };

  const handleFlip = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const out = await flipPdf(file.bytes, axis);
      setResultBytes(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to flip PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResultBytes(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="flip"
      toolName="Flip PDF"
      description="Mirror every page of a PDF horizontally, vertically, or both while preserving crisp vector content."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {resultBytes && file ? (
        <ResultCard
          filename={file.name.replace(/\.pdf$/i, "") + `-flipped-${axis}.pdf`}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          notes={`Mirrored ${file.pageCount} page(s) (${axis}).`}
          onDownload={(n) => downloadBytes(resultBytes, n || "flipped.pdf")}
          onReset={reset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF to mirror"
          subtitle="Flip horizontally, vertically, or both"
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
            {([
              { id: "horizontal", title: "Horizontal Flip", desc: "Mirror left-to-right (ideal for iron-on transfers)." },
              { id: "vertical", title: "Vertical Flip", desc: "Mirror top-to-bottom upside-down." },
              { id: "both", title: "Flip Both Axes", desc: "Mirror horizontally and vertically (180° reflection)." },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAxis(opt.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  axis === opt.id ? "border-primary bg-primary/5" : "border-border bg-surface"
                }`}
              >
                <p className="text-sm font-semibold text-foreground">{opt.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{opt.desc}</p>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleFlip}
            className="primary-button w-full"
          >
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlipHorizontal2 className="h-4 w-4" />}
            <span>Flip PDF Pages</span>
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
