"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, EyeOff, FileText, Loader2, ShieldAlert } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { applyAutoRedactPii, PiiCategory, PiiMatch, scanPdfForPii } from "@/lib/pdf/auto-redact";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

const ALL_CATEGORIES: { id: PiiCategory; label: string }[] = [
  { id: "aadhaar", label: "Aadhaar" },
  { id: "pan", label: "PAN Card" },
  { id: "card", label: "Credit / Debit Cards" },
  { id: "email", label: "Emails" },
  { id: "phone", label: "Phone Numbers" },
  { id: "custom", label: "Custom Text / Regex" },
];

export default function AutoRedactPiiPage() {
  const [file, setFile] = useState<{ name: string; size: number; bytes: Uint8Array; pageCount: number } | null>(null);
  const [enabledCats, setEnabledCats] = useState<Set<PiiCategory>>(
    new Set(["aadhaar", "pan", "card", "email", "phone"])
  );
  const [customPattern, setCustomPattern] = useState("");
  const [matches, setMatches] = useState<PiiMatch[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [hasScanned, setHasScanned] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isRedacting, setIsRedacting] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; redactedCount: number; verified: boolean } | null>(null);

  const runScan = async (bytes: Uint8Array, cats: Set<PiiCategory>, custom: string) => {
    setIsScanning(true);
    setErrorMessage(null);
    try {
      const found = await scanPdfForPii(bytes, cats, custom);
      setMatches(found);
      setSelectedIds(new Set(found.map((m) => m.id)));
      setHasScanned(true);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to scan PDF for PII.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResult(null);
    const f = files[0];
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const info = await getPdfInfo(bytes);
      setFile({ name: f.name, size: f.size, bytes, pageCount: info.pageCount });
      await runScan(bytes, enabledCats, customPattern);
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "Invalid PDF"}`);
    }
  };

  const toggleCat = (cat: PiiCategory) => {
    setEnabledCats((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const handleRedact = async () => {
    if (!file) return;
    const chosen = matches.filter((m) => selectedIds.has(m.id));
    if (chosen.length === 0) {
      setErrorMessage("Select at least one detected item to redact.");
      return;
    }
    setIsRedacting(true);
    setErrorMessage(null);
    try {
      const out = await applyAutoRedactPii(file.bytes, chosen, (c, t) =>
        setProgress({ current: c, total: t })
      );
      setResult(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Redaction failed.");
    } finally {
      setIsRedacting(false);
      setProgress(null);
    }
  };

  const reset = () => {
    setFile(null);
    setMatches([]);
    setSelectedIds(new Set());
    setHasScanned(false);
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="auto-redact-pii"
      toolName="Auto-Redact PII"
      description="Automatically detect Aadhaar, PAN, payment cards, emails, and phone numbers, then permanently erase them locally."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {result && file ? (
        <ResultCard
          filename={file.name.replace(/\.pdf$/i, "") + "-pii-redacted.pdf"}
          filesize={result.bytes.byteLength}
          pdfBytes={result.bytes}
          notes={`Permanently redacted ${result.redactedCount} region(s). Review each rendered page before sharing.`}
          onDownload={(n) => downloadBytes(result.bytes, n || "pii-redacted.pdf")}
          onReset={reset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF to scan for PII"
          subtitle="Detects Aadhaar, PAN, cards, emails & phones 100% locally"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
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

          {/* Filter Categories */}
          <div className="rounded-xl border border-border bg-surface-subtle/40 p-4 space-y-3 text-xs">
            <div className="flex flex-wrap gap-2">
              {ALL_CATEGORIES.map((c) => {
                const active = enabledCats.has(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCat(c.id)}
                    className={`rounded-full border px-3 py-1 font-medium transition ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface text-muted-foreground"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            {enabledCats.has("custom") && (
              <input
                type="text"
                value={customPattern}
                onChange={(e) => setCustomPattern(e.target.value)}
                placeholder="Custom word or regex (e.g. Account No|CONFIDENTIAL)"
                className="w-full rounded-lg border border-border bg-surface px-3 py-1.5"
              />
            )}

            <button
              type="button"
              disabled={isScanning}
              onClick={() => runScan(file.bytes, enabledCats, customPattern)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold hover:border-primary"
            >
              {isScanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              <span>Re-scan with selected detectors</span>
            </button>
          </div>

          {isScanning ? (
            <div className="flex items-center gap-2 py-8 text-xs text-muted-foreground justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span>Scanning document text layer…</span>
            </div>
          ) : hasScanned && matches.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface-subtle/40 p-8 text-center text-xs">
              <CheckCircle2 className="mx-auto h-7 w-7 text-success mb-2" />
              <p className="font-semibold text-foreground">No matching PII patterns found</p>
              <p className="mt-1 text-muted-foreground">
                If this PDF is scanned images without a text layer, run Searchable PDF (OCR) first or use Redact PDF manually.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">
                  {selectedIds.size} of {matches.length} finding(s) selected for permanent redaction
                </span>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setSelectedIds(new Set(matches.map((m) => m.id)))} className="text-primary hover:underline">
                    Select all
                  </button>
                  <button type="button" onClick={() => setSelectedIds(new Set())} className="text-muted-foreground hover:text-foreground">
                    Clear
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-border rounded-xl border border-border">
                {matches.map((m) => (
                  <label key={m.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs cursor-pointer hover:bg-surface-subtle/40">
                    <span className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(m.id)}
                        onChange={() => {
                          setSelectedIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(m.id)) next.delete(m.id);
                            else next.add(m.id);
                            return next;
                          });
                        }}
                      />
                      <span className="rounded bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold text-foreground shrink-0">
                        {m.label}
                      </span>
                      <code className="truncate font-mono text-foreground">{m.value}</code>
                    </span>
                    <span className="text-muted-foreground shrink-0 ml-2">Page {m.page + 1}</span>
                  </label>
                ))}
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Selected text runs are blacked out. All pages are saved as images, including pages without redactions.
                </span>
              </div>

              <button
                type="button"
                disabled={isRedacting || selectedIds.size === 0}
                onClick={handleRedact}
                className="primary-button w-full"
              >
                {isRedacting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Redacting{progress ? ` (page ${progress.current}/${progress.total})` : "…"}</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-4 w-4" />
                    <span>Permanently Redact {selectedIds.size} Item(s)</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </ToolPageLayout>
  );
}
