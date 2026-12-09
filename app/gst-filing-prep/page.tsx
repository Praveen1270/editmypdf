"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, FileText, Landmark, Loader2, Trash2 } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { GstPrepResult, GstPresetId, prepareGstFilingPdfs } from "@/lib/pdf/gst-filing-prep";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

type FilingMode = "single" | "batch" | "annexure";

export default function GstFilingPrepPage() {
  const [mode, setMode] = useState<FilingMode>("single");
  const [preset, setPreset] = useState<GstPresetId>("scn-reply");
  const [maxMbPerPart, setMaxMbPerPart] = useState(5);
  const [maxParts, setMaxParts] = useState(4);
  const [compressFirst, setCompressFirst] = useState(true);
  const [files, setFiles] = useState<{ name: string; size: number; bytes: Uint8Array }[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMsg, setProgressMsg] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<GstPrepResult | null>(null);

  const selectPreset = (p: GstPresetId) => {
    setPreset(p);
    if (p === "scn-reply") {
      setMaxMbPerPart(5);
      setMaxParts(4);
    } else if (p === "appeal") {
      setMaxMbPerPart(5);
      setMaxParts(5);
    }
  };

  const handleFiles = async (incoming: File[]) => {
    setErrorMessage(null);
    setResult(null);
    const items: { name: string; size: number; bytes: Uint8Array }[] = [];
    for (const f of incoming) {
      try {
        items.push({ name: f.name, size: f.size, bytes: new Uint8Array(await f.arrayBuffer()) });
      } catch (err: any) {
        setErrorMessage(`Could not read "${f.name}": ${err?.message || "Invalid file"}`);
      }
    }
    setFiles((prev) => (mode === "single" ? items.slice(0, 1) : [...prev, ...items]));
  };

  const handleRun = async () => {
    if (files.length === 0) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const res = await prepareGstFilingPdfs(files, {
        preset,
        maxMbPerPart,
        maxParts,
        compressFirst,
        onProgress: setProgressMsg,
      });
      setResult(res);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to prepare GST filing PDFs.");
    } finally {
      setIsProcessing(false);
      setProgressMsg("");
    }
  };

  const reset = () => {
    setFiles([]);
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="gst-filing-prep"
      toolName="GST Filing Prep"
      description="Compress & split compiled PDFs to meet GST portal upload limits — SCN Reply (4×5MB) and Appeal (5×5MB). 100% local."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {/* Portal Badges & Mode Switcher */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-border bg-surface-subtle p-1">
          {([
            { id: "single", label: "Single" },
            { id: "batch", label: "Batch" },
            { id: "annexure", label: "Annexure" },
          ] as const).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setResult(null);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                mode === m.id ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => selectPreset("scn-reply")}
            className={`rounded-full border px-3 py-1 font-semibold transition ${
              preset === "scn-reply" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-foreground"
            }`}
          >
            SCN (4×5MB)
          </button>
          <button
            type="button"
            onClick={() => selectPreset("appeal")}
            className={`rounded-full border px-3 py-1 font-semibold transition ${
              preset === "appeal" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-foreground"
            }`}
          >
            APL (5×5MB)
          </button>
          <button
            type="button"
            onClick={() => selectPreset("custom")}
            className={`rounded-full border px-3 py-1 font-semibold transition ${
              preset === "custom" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-foreground"
            }`}
          >
            Custom
          </button>
        </div>
      </div>

      {result ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-surface-subtle/50 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span>
                  Prepared {result.parts.length} part(s) (Original: {formatFileSize(result.originalBytes)})
                </span>
              </span>
              {result.exceedsMaxParts && (
                <span className="text-warning-text font-medium">
                  Exceeds {maxParts}-slot limit — consider stronger compression
                </span>
              )}
            </div>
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
            filename={`gst-${preset}-parts.zip`}
            filesize={result.zipBytes.byteLength}
            fileExtension=".zip"
            notes={`Ready for GST portal upload (${result.parts.length} parts, max ${maxMbPerPart} MB each).`}
            onDownload={(n) => downloadBytes(result.zipBytes, n || `gst-${preset}-parts.zip`, "application/zip")}
            onReset={reset}
          />
        </div>
      ) : files.length === 0 ? (
        <DropZone
          accept=".pdf"
          multiple={mode !== "single"}
          title="Drop your PDF here or tap to browse"
          subtitle="100% local · no upload · prepares SCN Reply, Appeal, or Annexure bundles"
          onFilesSelected={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <p className="text-sm font-semibold text-foreground">{files.length} PDF(s) queued</p>
            <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-destructive">
              Clear
            </button>
          </div>

          <div className="space-y-2">
            {files.map((f, i) => (
              <div key={`${f.name}-${i}`} className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/40 px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 truncate pr-3">
                  <FileText className="h-4 w-4 text-primary shrink-0" />
                  <span className="truncate font-medium text-foreground">{f.name}</span>
                  <span className="text-muted-foreground shrink-0">{formatFileSize(f.size)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label="Remove"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {mode !== "single" && (
            <DropZone
              accept=".pdf"
              multiple
              title="+ Merge additional PDFs first"
              subtitle="Add annexures or replies in order"
              onFilesSelected={handleFiles}
            />
          )}

          <div className="grid gap-3 sm:grid-cols-3 rounded-xl border border-border bg-surface-subtle/40 p-4 text-xs">
            <div>
              <label className="block font-semibold text-foreground mb-1">Max MB per Part</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={maxMbPerPart}
                onChange={(e) => setMaxMbPerPart(Math.max(0.5, parseFloat(e.target.value) || 5))}
                className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-foreground mb-1">Portal Max Slots</label>
              <input
                type="number"
                min={1}
                max={20}
                value={maxParts}
                onChange={(e) => setMaxParts(Math.max(1, parseInt(e.target.value, 10) || 4))}
                className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5"
              />
            </div>
            <label className="flex items-center gap-2 self-end pb-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={compressFirst}
                onChange={(e) => setCompressFirst(e.target.checked)}
              />
              <span>Compress before splitting</span>
            </label>
          </div>

          <button type="button" disabled={isProcessing} onClick={handleRun} className="primary-button w-full">
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{progressMsg || "Preparing GST filing parts…"}</span>
              </>
            ) : (
              <>
                <Landmark className="h-4 w-4" />
                <span>Prepare Portal-Ready Parts</span>
              </>
            )}
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
