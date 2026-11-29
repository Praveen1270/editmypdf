"use client";

import { useState } from "react";
import JSZip from "jszip";
import { AlertCircle, FileArchive, FileText, Loader2, Trash2 } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function PdfToZipPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [archiveName, setArchiveName] = useState("documents-bundle");
  const [level, setLevel] = useState<1 | 6 | 9>(6);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [zipBytes, setZipBytes] = useState<Uint8Array | null>(null);

  const handleFiles = (incoming: File[]) => {
    setErrorMessage(null);
    setFiles((prev) => [...prev, ...incoming]);
  };

  const handleZip = async () => {
    if (files.length === 0) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const zip = new JSZip();
      const usedNames = new Set<string>();
      for (const file of files) {
        const clean = file.name.replace(/[\\/]/g, "_");
        let name = clean, count = 2;
        while (usedNames.has(name.toLowerCase())) name = clean.replace(/(\.[^.]+)?$/, '-' + count++ + '$1');
        usedNames.add(name.toLowerCase()); zip.file(name, await file.arrayBuffer());
      }
      const out = await zip.generateAsync({
        type: "uint8array",
        compression: "DEFLATE",
        compressionOptions: { level },
      });
      setZipBytes(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to build ZIP archive.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFiles([]);
    setZipBytes(null);
    setErrorMessage(null);
  };

  const totalInputSize = files.reduce((sum, f) => sum + f.size, 0);

  return (
    <ToolPageLayout
      toolId="pdf-to-zip"
      toolName="PDF to ZIP"
      description="Bundle multiple PDFs into a single compressed ZIP archive locally in your browser."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {zipBytes ? (
        <ResultCard
          filename={`${archiveName.trim() || "documents-bundle"}.zip`}
          filesize={zipBytes.byteLength}
          fileExtension=".zip"
          notes={`Archived ${files.length} file(s) (input total ${formatFileSize(totalInputSize)}).`}
          onDownload={(n) =>
            downloadBytes(zipBytes, n || `${archiveName || "documents-bundle"}.zip`, "application/zip")
          }
          onReset={reset}
        />
      ) : files.length === 0 ? (
        <DropZone
          accept=".pdf"
          multiple
          title="Drop PDFs to bundle into a ZIP"
          subtitle="Select one or more PDF files"
          onFilesSelected={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <p className="text-sm font-semibold text-foreground">
              {files.length} file(s) · {formatFileSize(totalInputSize)}
            </p>
            <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-destructive">
              Clear all
            </button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {files.map((f, idx) => (
              <div key={`${f.name}-${idx}`} className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/40 px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 truncate pr-3">
                  <FileText className="h-4 w-4 text-primary shrink-0" />
                  <span className="truncate font-medium text-foreground">{f.name}</span>
                  <span className="text-muted-foreground shrink-0">{formatFileSize(f.size)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label="Remove file"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <DropZone
            accept=".pdf"
            multiple
            title="Add more PDFs"
            subtitle="Drop additional files to include"
            onFilesSelected={handleFiles}
          />

          <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-border bg-surface-subtle/40 p-4 text-xs">
            <div>
              <label className="block font-semibold text-foreground mb-1">Archive Name</label>
              <input
                type="text"
                value={archiveName}
                onChange={(e) => setArchiveName(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground"
              />
            </div>
            <div>
              <label className="block font-semibold text-foreground mb-1">Compression Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(parseInt(e.target.value, 10) as 1 | 6 | 9)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground"
              >
                <option value={1}>Fast (Level 1)</option>
                <option value={6}>Balanced (Level 6)</option>
                <option value={9}>Maximum (Level 9)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleZip}
            className="primary-button w-full"
          >
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileArchive className="h-4 w-4" />}
            <span>Create ZIP Archive ({files.length} files)</span>
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
