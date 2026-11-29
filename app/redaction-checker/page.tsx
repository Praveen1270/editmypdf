"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, AlertTriangle, CheckCircle2, FileText, Loader2, RefreshCw, SearchCheck, ShieldAlert } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { checkPdfRedactions, RedactionAuditReport } from "@/lib/pdf/redaction-checker";
import { formatFileSize } from "@/lib/utils";

export default function RedactionCheckerPage() {
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [report, setReport] = useState<RedactionAuditReport | null>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setReport(null);
    setIsChecking(true);
    const f = files[0];
    setFileName(f.name);
    setFileSize(f.size);
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const res = await checkPdfRedactions(bytes);
      setReport(res);
    } catch (err: any) {
      setErrorMessage(`Could not audit "${f.name}": ${err?.message || "Invalid PDF"}`);
    } finally {
      setIsChecking(false);
    }
  };

  const reset = () => {
    setFileName("");
    setReport(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="redaction-checker"
      toolName="Check if a PDF is really redacted"
      description="Find text still hidden under black boxes, unapplied redactions, and old incremental-save versions inside the file. Nothing is uploaded."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {isChecking ? (
        <div className="flex flex-col items-center justify-center py-14 text-sm text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary mb-3" />
          <span>Running 3 local redaction audits…</span>
        </div>
      ) : !report ? (
        <DropZone
          accept=".pdf"
          multiple={false}
          title="Choose a redacted PDF to check"
          subtitle="The file is read in your browser and never uploaded"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{fileName}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(fileSize)} · {report.pageCount} page(s)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Check another PDF</span>
            </button>
          </div>

          {/* Overall Verdict */}
          <div
            className={`rounded-2xl border p-5 flex items-start gap-3 ${
              report.status === "clean"
                ? "border-success/30 bg-success/10"
                : report.status === "warning"
                ? "border-amber-500/30 bg-amber-500/10"
                : "border-destructive/30 bg-destructive/10"
            }`}
          >
            {report.status === "clean" ? (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-success" />
            ) : report.status === "warning" ? (
              <AlertTriangle className="h-6 w-6 shrink-0 text-amber-600" />
            ) : (
              <ShieldAlert className="h-6 w-6 shrink-0 text-destructive" />
            )}
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {report.status === "clean"
                  ? "No Overlaid Text Leaks Found"
                  : report.status === "warning"
                  ? "Incremental Save History Detected"
                  : "Recoverable Text Detected Behind Redactions"}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">{report.summary}</p>
            </div>
          </div>

          {/* 3 Audit Checks */}
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-border bg-surface-subtle/40 p-4">
              <p className="font-semibold text-foreground">1. Text Under Dark Boxes</p>
              <p className="mt-1 text-muted-foreground">
                {report.darkOverlayCount} dark box(es) scanned ·{" "}
                <strong className="text-foreground">{report.leakedFindings.length} leak(s)</strong>
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface-subtle/40 p-4">
              <p className="font-semibold text-foreground">2. Unapplied Redact Marks</p>
              <p className="mt-1 text-muted-foreground">
                <strong className="text-foreground">{report.unappliedRedactAnnotations}</strong> pending /Redact annotation(s)
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface-subtle/40 p-4">
              <p className="font-semibold text-foreground">3. Incremental Save Revisions</p>
              <p className="mt-1 text-muted-foreground">
                <strong className="text-foreground">{report.eofRevisions}</strong> %%EOF trailer(s) in file
              </p>
            </div>
          </div>

          {report.leakedFindings.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Recoverable Text Snippets ({report.leakedFindings.length})
                </h3>
                <Link href="/redact-pdf" className="text-xs font-semibold text-primary hover:underline">
                  Fix permanently with Redact PDF →
                </Link>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-border rounded-xl border border-border">
                {report.leakedFindings.map((f, i) => (
                  <div key={i} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                    <code className="font-mono text-destructive truncate pr-4">{f.text}</code>
                    <span className="text-muted-foreground shrink-0">
                      Page {f.pageNumber} ({f.source})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {report.eofRevisions > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/40 px-4 py-3 text-xs">
              <span className="text-muted-foreground">
                Tip: Flatten or re-save the PDF to strip earlier incremental revisions.
              </span>
              <Link href="/flatten-pdf" className="font-semibold text-primary hover:underline shrink-0 ml-3">
                Flatten PDF →
              </Link>
            </div>
          )}
        </div>
      )}
    </ToolPageLayout>
  );
}
