"use client";

import { useState } from "react";
import { AlertCircle, FileText, ListOrdered, Loader2, Trash2 } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { applyBatesNumbering, BatesPosition, formatBatesLabel } from "@/lib/pdf/bates";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

interface BatesFile {
  name: string;
  size: number;
  pageCount: number;
  bytes: Uint8Array;
}

export default function BatesNumberingPage() {
  const [files, setFiles] = useState<BatesFile[]>([]);
  const [prefix, setPrefix] = useState("DOC-");
  const [suffix, setSuffix] = useState("");
  const [startNumber, setStartNumber] = useState(1);
  const [digits, setDigits] = useState(6);
  const [position, setPosition] = useState<BatesPosition>("bottom-right");
  const [fontSize, setFontSize] = useState(10);
  const [colorHex, setColorHex] = useState("#111827");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{
    type: "pdf" | "zip";
    bytes: Uint8Array;
    filename: string;
    lastNumber: number;
    totalPages: number;
  } | null>(null);

  const handleFiles = async (incoming: File[]) => {
    setErrorMessage(null);
    const items: BatesFile[] = [];
    for (const f of incoming) {
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const info = await getPdfInfo(bytes);
        items.push({ name: f.name, size: f.size, pageCount: info.pageCount, bytes });
      } catch (err: any) {
        setErrorMessage(`Could not read "${f.name}": ${err?.message || "Invalid PDF"}`);
      }
    }
    setFiles((prev) => [...prev, ...items]);
  };

  const handleRun = async () => {
    if (files.length === 0) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const out = await applyBatesNumbering(
        files.map((f) => ({ name: f.name, bytes: f.bytes })),
        { prefix, suffix, startNumber, digits, position, fontSize, colorHex }
      );
      setResult(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to apply Bates numbers.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFiles([]);
    setResult(null);
    setErrorMessage(null);
  };

  const sampleStart = formatBatesLabel(startNumber, { prefix, suffix, digits });
  const totalPages = files.reduce((sum, f) => sum + f.pageCount, 0);
  const sampleEnd = formatBatesLabel(startNumber + Math.max(0, totalPages - 1), {
    prefix,
    suffix,
    digits,
  });

  return (
    <ToolPageLayout
      toolId="bates-numbering"
      toolName="Bates Numbering"
      description="Stamp sequential Bates numbers across one or multiple PDFs, continuing smoothly between files."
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
          notes={`Stamped ${result.totalPages} pages from ${sampleStart} through ${formatBatesLabel(result.lastNumber, { prefix, suffix, digits })}.`}
          onDownload={(n) =>
            downloadBytes(
              result.bytes,
              n || result.filename,
              result.type === "zip" ? "application/zip" : "application/pdf"
            )
          }
          onReset={reset}
        />
      ) : files.length === 0 ? (
        <DropZone
          accept=".pdf"
          multiple
          title="Drop one or more PDFs for Bates numbering"
          subtitle="Files are numbered sequentially in order"
          onFilesSelected={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <p className="text-sm font-semibold text-foreground">
              {files.length} PDF(s) · {totalPages} total pages
            </p>
            <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-destructive">
              Clear all
            </button>
          </div>

          <div className="space-y-2">
            {files.map((f, idx) => (
              <div key={`${f.name}-${idx}`} className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/40 px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 truncate pr-3">
                  <FileText className="h-4 w-4 text-primary shrink-0" />
                  <span className="truncate font-medium text-foreground">{f.name}</span>
                  <span className="text-muted-foreground shrink-0">
                    {formatFileSize(f.size)} · {f.pageCount}p
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label="Remove"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <DropZone
            accept=".pdf"
            multiple
            title="Add another PDF to the production"
            subtitle="Numbering continues sequentially across files"
            onFilesSelected={handleFiles}
          />

          <div className="grid gap-3 sm:grid-cols-3 rounded-xl border border-border bg-surface-subtle/40 p-4 text-xs">
            <div>
              <label className="block font-semibold text-foreground mb-1">Prefix</label>
              <input value={prefix} onChange={(e) => setPrefix(e.target.value)} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-semibold text-foreground mb-1">Suffix</label>
              <input value={suffix} onChange={(e) => setSuffix(e.target.value)} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-semibold text-foreground mb-1">Start Number</label>
              <input type="number" min={0} value={startNumber} onChange={(e) => setStartNumber(Math.max(0, parseInt(e.target.value, 10) || 0))} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-semibold text-foreground mb-1">Zero-Pad Digits</label>
              <input type="number" min={1} max={12} value={digits} onChange={(e) => setDigits(Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 6)))} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-semibold text-foreground mb-1">Corner Position</label>
              <select value={position} onChange={(e) => setPosition(e.target.value as BatesPosition)} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5">
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-right">Top Right</option>
                <option value="top-center">Top Center</option>
                <option value="top-left">Top Left</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-foreground mb-1">Font Size &amp; Color</label>
              <div className="flex gap-2">
                <input type="number" min={6} max={24} value={fontSize} onChange={(e) => setFontSize(parseInt(e.target.value, 10) || 10)} className="w-20 rounded-lg border border-border bg-surface px-2.5 py-1.5" />
                <input type="color" value={colorHex} onChange={(e) => setColorHex(e.target.value)} className="h-9 w-12 rounded border border-border bg-surface p-0.5" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-xs text-foreground">
            Range preview: <code className="font-mono font-semibold">{sampleStart}</code> →{" "}
            <code className="font-mono font-semibold">{sampleEnd}</code> ({totalPages} pages)
          </div>

          <button type="button" disabled={isProcessing} onClick={handleRun} className="primary-button w-full">
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListOrdered className="h-4 w-4" />}
            <span>Apply Bates Numbers</span>
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
