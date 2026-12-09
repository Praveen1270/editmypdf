"use client";

import { useState } from "react";
import {
  Eraser,
  Loader2,
  FileText,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
} from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { PdfPagePreview } from "@/components/pdf/PdfPagePreview";
import { redactPdf, RedactRect } from "@/lib/pdf/redact";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

const QUICK_PATTERNS = [
  { label: "Emails", pattern: "[\\w.+-]+@[\\w-]+\\.[\\w.-]+" },
  { label: "Phone numbers", pattern: "(?:\\+?\\d{1,3}[\\s.-]?)?\\(?\\d{3}\\)?[\\s.-]?\\d{3}[\\s.-]?\\d{4}" },
  { label: "SSN / Tax ID", pattern: "\\b\\d{3}-\\d{2}-\\d{4}\\b" },
  { label: "Card numbers", pattern: "\\b(?:\\d{4}[\\s-]?){3}\\d{4}\\b" },
];

export default function RedactPdfPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    pageCount: number;
    bytes: Uint8Array;
  } | null>(null);
  const [previewPage, setPreviewPage] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [redactedCount, setRedactedCount] = useState(0);
  const [verified, setVerified] = useState(true);
  const [remaining, setRemaining] = useState<string[]>([]);
  const [mode, setMode] = useState<"safe" | "precise">("safe");
  const [searchTerms, setSearchTerms] = useState("");
  const [useRegex, setUseRegex] = useState(false);
  const [rects, setRects] = useState<RedactRect[]>([]);
  const [rectInput, setRectInput] = useState({ page: 1, x: 40, y: 650, width: 140, height: 22 });

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResultBytes(null);
    const f = files[0];
    try {
      const buffer = await f.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const info = await getPdfInfo(bytes);
      setFile({ name: f.name, size: f.size, pageCount: info.pageCount, bytes });
      setPreviewPage(0);
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "File error"}`);
    }
  };

  const applyQuickPattern = (pattern: string) => {
    setUseRegex(true);
    setSearchTerms((prev) => (prev.trim() ? `${prev.trim()}\n${pattern}` : pattern));
  };

  const addRect = () => {
    if (!file) return;
    setRects((r) => [
      ...r,
      {
        page: Math.max(0, Math.min(file.pageCount - 1, rectInput.page - 1)),
        x: rectInput.x,
        y: rectInput.y,
        width: rectInput.width,
        height: rectInput.height,
      },
    ]);
  };

  const handleRedact = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const terms = searchTerms
        .split(useRegex ? /\r?\n/ : /[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await redactPdf(file.bytes, { rects, searchTerms: terms, useRegex, mode });
      setResultBytes(res.bytes);
      setRedactedCount(res.redactedCount);
      setVerified(res.verified);
      setRemaining(res.remainingMatches);
    } catch (err: any) {
      setErrorMessage(`Failed to redact: ${err?.message || "Unknown error"}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = (customFilename?: string) => {
    if (!resultBytes || !file) return;
    downloadBytes(
      resultBytes,
      customFilename || file.name.replace(/\.pdf$/i, "") + "-redacted.pdf",
      "application/pdf"
    );
  };

  const handleReset = () => {
    setFile(null);
    setResultBytes(null);
    setRects([]);
    setErrorMessage(null);
    setRemaining([]);
    setPreviewPage(0);
  };

  return (
    <ToolPageLayout
      toolId="redact"
      toolName="Redact PDF"
      description="Black out selected regions and rebuild every page as an image. Review the output for sensitive details before sharing."
    >
      {resultBytes && file ? (
        <div className="space-y-4">
          <div className="mx-auto max-w-xl flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-xs">
            {verified ? (
              <CheckCircle2 className="h-4 w-4 text-success-text shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-warning-text shrink-0" />
            )}
            <span className="font-medium text-foreground">
              Redacted {redactedCount} area(s).{" "}
              {!verified && remaining.length > 0 ? `Remaining matches: ${remaining.join(", ")}` : "Inspect the rendered pages before sharing."}
            </span>
          </div>
          <ResultCard
            filename={file.name.replace(/\.pdf$/i, "") + "-redacted.pdf"}
            filesize={resultBytes.byteLength}
            pdfBytes={resultBytes}
            notes={`Permanently scrubbed ${redactedCount} region(s) locally.`}
            onDownload={handleDownload}
            onReset={handleReset}
          />
        </div>
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF here"
          subtitle="or browse to permanently redact content"
          onFilesSelected={handleFileSelected}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
          {/* Left: Live Page Viewer */}
          <PdfPagePreview
            pdfBytes={file.bytes}
            pageCount={file.pageCount}
            pageIndex={previewPage}
            onPageChange={setPreviewPage}
            title="Document Preview"
          />

          {/* Right: Find & Redact Sidebar */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">{file.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatFileSize(file.size)} · {file.pageCount} {file.pageCount === 1 ? "page" : "pages"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="shrink-0 text-[11px] font-medium text-muted-foreground hover:text-destructive"
                >
                  Change file
                </button>
              </div>

              <button
                type="button"
                onClick={handleRedact}
                disabled={isProcessing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-xs transition hover:brightness-95 disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Redacting…</span>
                  </>
                ) : (
                  <>
                    <Eraser className="h-4 w-4" />
                    <span>Apply Redactions</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            {errorMessage && (
              <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="rounded-2xl border border-border bg-surface p-4 space-y-4">
              <div>
                <h2 className="text-xs font-semibold text-foreground mb-2">Find &amp; redact</h2>
                <p className="text-[11px] text-muted-foreground mb-2">Quick PII presets:</p>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {QUICK_PATTERNS.map((qp) => (
                    <button
                      key={qp.label}
                      type="button"
                      onClick={() => applyQuickPattern(qp.pattern)}
                      className="rounded-lg border border-border bg-surface-subtle/50 px-2.5 py-1 text-[11px] font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
                    >
                      + {qp.label}
                    </button>
                  ))}
                </div>

                <label className="block text-[11px] font-medium text-foreground mb-1">
                  {useRegex ? "Patterns (one per line)" : "Words or phrases (comma separated)"}
                </label>
                <textarea
                  rows={2}
                  value={searchTerms}
                  onChange={(e) => setSearchTerms(e.target.value)}
                  placeholder="Confidential, John Doe, 123-45-6789"
                  className="w-full rounded-xl border border-border bg-surface-subtle/50 px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
                <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={useRegex}
                    onChange={(e) => setUseRegex(e.target.checked)}
                    className="rounded border-border accent-primary"
                  />
                  <span>Treat entries as Regex patterns</span>
                </label>
              </div>

              <div className="border-t border-border pt-3 space-y-2">
                <label className="block text-xs font-semibold text-foreground">Mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as "safe" | "precise")}
                  className="h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-2.5 text-xs text-foreground"
                >
                  <option value="safe">Safe (permanent rasterization)</option>
                  <option value="precise">Precise (high-res rasterization)</option>
                </select>
              </div>

              <div className="border-t border-border pt-3 space-y-2">
                <label className="block text-xs font-semibold text-foreground">Manual redaction box (pt)</label>
                <div className="grid grid-cols-5 gap-1.5 items-end">
                  {[
                    { key: "page", label: "Pg" },
                    { key: "x", label: "X" },
                    { key: "y", label: "Y" },
                    { key: "width", label: "W" },
                    { key: "height", label: "H" },
                  ].map((f) => (
                    <div key={f.key}>
                      <span className="block text-[10px] text-muted-foreground mb-0.5">{f.label}</span>
                      <input
                        type="number"
                        value={(rectInput as any)[f.key]}
                        onChange={(e) => setRectInput((r) => ({ ...r, [f.key]: Number(e.target.value) }))}
                        className="h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-1.5 text-xs text-foreground"
                      />
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={addRect}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-subtle/50 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-subtle"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add manual box</span>
                </button>
                {rects.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {rects.map((r, idx) => (
                      <div key={idx} className="flex items-center justify-between rounded-lg bg-surface-subtle/40 px-2 py-1 text-[11px] text-muted-foreground">
                        <span>Page {r.page + 1}: ({r.x}, {r.y}) {r.width}×{r.height}</span>
                        <button
                          type="button"
                          onClick={() => setRects((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
