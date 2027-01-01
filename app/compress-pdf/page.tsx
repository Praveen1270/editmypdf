"use client";

import { useState, useEffect, useRef } from "react";
import { Minimize2, Loader2, FileText, Info, ArrowRight } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { compressPDF, CompressionPreset, CompressResult } from "@/lib/pdf/compress";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { trackExport } from "@/lib/export-analytics";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

const TARGET_PRESETS_KB = [100, 250, 500, 1024, 2048];

export default function CompressPdfPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);

  const [mode, setMode] = useState<"level" | "target">("level");
  const [preset, setPreset] = useState<CompressionPreset>("recommended");
  const [targetKb, setTargetKb] = useState<number>(500);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<CompressResult | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    const f = files[0];

    try {
      const buffer = await f.arrayBuffer();
      const uint8 = new Uint8Array(buffer);
      const info = await getPdfInfo(uint8);

      setFile({
        name: f.name,
        size: f.size,
        bytes: uint8,
        pageCount: info.pageCount,
      });
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "File error"}`);
    }
  };

  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const handleCompress = async () => {
    if (!file || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      if (mode === "level") {
        const res = await compressPDF(file.bytes, preset, (curr, total) => {
          setProgress({ current: curr, total });
        }, controller.signal);
        if (!controller.signal.aborted) setResult(res);
      } else {
        const targetBytes = Math.max(20, targetKb) * 1024;
        const order: CompressionPreset[] = ["low", "recommended", "high"];
        let best: CompressResult | null = null;

        for (const candidate of order) {
          const attempt = await compressPDF(file.bytes, candidate, (curr, total) => {
            setProgress({ current: curr, total });
          }, controller.signal);
          if (!best || attempt.compressedSize < best.compressedSize) {
            best = attempt;
          }
          if (attempt.compressedSize <= targetBytes) {
            best = {
              ...attempt,
              notes: `${attempt.notes} Met target size (${targetKb} KB) using ${candidate === "recommended" ? "Balanced" : candidate === "high" ? "Maximum" : "Low"}.`,
            };
            break;
          }
        }
        if (best && !controller.signal.aborted) {
          setResult(best.compressedSize <= targetBytes ? best : {
            ...best,
            notes: `Still above ${targetKb} KB. This is the smallest result. ${best.notes}`,
          });
        }
      }
    } catch (err: any) {
      if (!controller.signal.aborted) setErrorMessage(err?.message || "Failed to compress PDF.");
    } finally {
      request.current = null;
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleReset = () => {
    setFile(null);
    setResult(null);
    setErrorMessage(null);
  };

  const handleDownload = (customFilename?: string) => {
    if (result) {
      downloadBytes(result.bytes, customFilename || (file ? `compressed-${file.name}` : "compressed.pdf"));
      trackExport("compress");
    }
  };

  return (
    <ToolPageLayout
      toolId="compress"
      toolName="Compress PDF"
      description="Reduce PDF file size locally using structural optimization or target file-size budgets."
    >
      {result ? (
        <ResultCard
          filename={file ? `compressed-${file.name}` : "compressed.pdf"}
          filesize={result.compressedSize}
          reductionPercentage={result.reductionPercentage}
          pdfBytes={result.bytes}
          notes={result.notes}
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF file here"
          subtitle="or browse to select a document to compress"
          onFilesSelected={handleFileSelected}
        />
      ) : (
        <div className="mx-auto max-w-2xl space-y-4">
          {/* File header strip */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)} · {file.pageCount} {file.pageCount === 1 ? "page" : "pages"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="shrink-0 text-xs font-medium text-muted-foreground hover:text-destructive"
            >
              Change file
            </button>
          </div>

          {/* Smart PDF Compression Card */}
          <div className="rounded-2xl border border-border bg-surface p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Smart PDF Compression</h2>
                <p className="text-xs text-muted-foreground">
                  Choose a quality preset or set a maximum target file size.
                </p>
              </div>

              <div className="inline-flex rounded-xl border border-border bg-surface-subtle/60 p-1">
                <button
                  type="button"
                  onClick={() => setMode("level")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    mode === "level"
                      ? "bg-surface text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Compression level
                </button>
                <button
                  type="button"
                  onClick={() => setMode("target")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    mode === "target"
                      ? "bg-surface text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Target file size
                </button>
              </div>
            </div>

            {mode === "level" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(
                  [
                    {
                      id: "low",
                      title: "Low Compression",
                      badge: "Lossless",
                      desc: "Structural cleanup preserving 100% vector & font fidelity.",
                    },
                    {
                      id: "recommended",
                      title: "Balanced",
                      badge: "Popular",
                      desc: "Turns pages into images (108 DPI, 75% JPEG).",
                    },
                    {
                      id: "high",
                      title: "Maximum",
                      badge: "Smallest",
                      desc: "Turns pages into images (72 DPI, 55% JPEG).",
                    },
                  ] as const
                ).map((item) => {
                  const active = preset === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPreset(item.id)}
                      className={`flex flex-col rounded-xl border p-4 text-left transition ${
                        active
                          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                          : "border-border bg-surface-subtle/30 hover:border-foreground/30"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">{item.title}</span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                            active
                              ? "bg-primary text-primary-foreground"
                              : "bg-surface text-muted-foreground border border-border"
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                        {item.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-2">
                    Quick target size
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {TARGET_PRESETS_KB.map((kb) => (
                      <button
                        key={kb}
                        type="button"
                        onClick={() => setTargetKb(kb)}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          targetKb === kb
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                        }`}
                      >
                        {kb >= 1024 ? `${kb / 1024} MB` : `${kb} KB`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground">
                    Custom target (KB)
                  </label>
                  <input
                    type="number"
                    min={20}
                    step={50}
                    value={targetKb}
                    onChange={(e) => setTargetKb(Math.max(20, parseInt(e.target.value, 10) || 100))}
                    className="mt-1.5 h-9 w-40 rounded-xl border border-border bg-surface-subtle/50 px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
              </div>
            )}

            <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-subtle/40 p-3 text-[11px] text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                Low preserves selectable text. Balanced and Maximum flatten pages into images, losing text selection, links and form fields. Target mode can use these settings. Keep the original.
              </span>
            </div>

            {errorMessage && (
              <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                {errorMessage}
              </div>
            )}

            {isProcessing && (
              <div className="flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>
                  Compressing locally…{" "}
                  {progress ? `(${progress.current} of ${progress.total})` : ""}
                </span>
                <button type="button" className="px-3 underline" onClick={() => request.current?.abort()}>Cancel</button>
              </div>
            )}

            <button
              type="button"
              onClick={handleCompress}
              disabled={isProcessing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-xs transition hover:brightness-95 disabled:opacity-50"
            >
              <Minimize2 className="h-4 w-4" />
              <span>Compress PDF</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
