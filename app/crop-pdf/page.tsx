"use client";

import { useState, useRef, useEffect } from "react";
import {
  Crop as CropIcon,
  Loader2,
  FileText,
  Info,
  Download,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Sliders,
  ShieldAlert,
} from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { cropPdf, CropMargins } from "@/lib/pdf/crop";
import { getPdfInfo, renderPdfPageToCanvas } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

type Unit = "pt" | "mm" | "in";

const PT_PER_IN = 72;
const PT_PER_MM = 72 / 25.4;

function fromPt(pt: number, unit: Unit): number {
  if (unit === "mm") return Math.round((pt / PT_PER_MM) * 10) / 10;
  if (unit === "in") return Math.round((pt / PT_PER_IN) * 100) / 100;
  return Math.round(pt);
}

function toPt(val: number, unit: Unit): number {
  if (unit === "mm") return val * PT_PER_MM;
  if (unit === "in") return val * PT_PER_IN;
  return val;
}

export default function CropPdfPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);

  // Margins in points (PDF user unit)
  const [marginsPt, setMarginsPt] = useState<CropMargins>({
    top: 36,
    bottom: 36,
    left: 36,
    right: 36,
  });

  const [unit, setUnit] = useState<Unit>("pt");
  const [aspect, setAspect] = useState<"free" | "original" | "1:1" | "4:3" | "16:9">("free");
  const [applyMode, setApplyMode] = useState<"all" | "custom">("all");
  const [pageRange, setPageRange] = useState("1");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageDimensions, setPageDimensions] = useState<{ width: number; height: number }>({ width: 595, height: 842 });

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResultBytes(null);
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
      setCurrentPage(1);
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "File error"}`);
    }
  };

  // Render current page to preview canvas
  useEffect(() => {
    if (!file || !canvasRef.current) return;
    let cancelled = false;

    async function render() {
      if (!file || !canvasRef.current) return;
      try {
        const viewport = await renderPdfPageToCanvas(file.bytes, currentPage, canvasRef.current, 1.2);
        if (!cancelled && viewport) {
          setPageDimensions({ width: viewport.width / 1.2, height: viewport.height / 1.2 });
        }
      } catch (err: any) {
        if (!cancelled && err?.name !== "RenderingCancelledException") {
          console.error("Render failed:", err);
        }
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [file, currentPage]);

  const handleMarginChange = (side: keyof CropMargins, val: number) => {
    const pt = Math.max(0, toPt(val, unit));
    setMarginsPt((prev) => ({ ...prev, [side]: pt }));
  };

  const handleCrop = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      let pageIndices: number[] | undefined;
      if (applyMode === "custom") {
        const pages = pageRange
          .split(/[,]/)
          .map((p) => parseInt(p.trim()) - 1)
          .filter((p) => !isNaN(p) && p >= 0 && p < file.pageCount);
        if (pages.length === 0) {
          throw new Error("Invalid page selection. Please enter valid page numbers (e.g. 1-3, 5).");
        }
        pageIndices = pages;
      }

      const bytes = await cropPdf(file.bytes, {
        margins: marginsPt,
        pageIndices,
      });

      setResultBytes(bytes);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to crop PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setResultBytes(null);
    setErrorMessage(null);
    setCurrentPage(1);
    setMarginsPt({ top: 36, bottom: 36, left: 36, right: 36 });
  };

  const handleDownload = () => {
    if (resultBytes && file) {
      downloadBytes(resultBytes, `cropped-${file.name}`, "application/pdf");
    }
  };

  // Calculate crop rectangle percentages for visual overlay
  const pw = pageDimensions.width || 595;
  const ph = pageDimensions.height || 842;
  const leftPct = Math.min(90, Math.max(0, (marginsPt.left / pw) * 100));
  const topPct = Math.min(90, Math.max(0, (marginsPt.top / ph) * 100));
  const rightPct = Math.min(90, Math.max(0, (marginsPt.right / pw) * 100));
  const bottomPct = Math.min(90, Math.max(0, (marginsPt.bottom / ph) * 100));
  const cropWPct = Math.max(5, 100 - leftPct - rightPct);
  const cropHPct = Math.max(5, 100 - topPct - bottomPct);

  return (
    <ToolPageLayout
      toolId="crop"
      toolName="Crop PDF"
      description="Trim PDF margins with live interactive visual preview and unit controls."
    >
      {/* Global Error Notice (visible across all states) */}
      {errorMessage && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Action could not be completed</p>
            <p className="mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {resultBytes && file ? (
        <ResultCard
          filename={`cropped-${file.name}`}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          fileExtension=".pdf"
          notes={`Cropped with margins: T:${Math.round(marginsPt.top)}pt, B:${Math.round(marginsPt.bottom)}pt, L:${Math.round(marginsPt.left)}pt, R:${Math.round(marginsPt.right)}pt.`}
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF here"
          subtitle="or browse to select and crop"
          onFilesSelected={handleFileSelected}
        />
      ) : (
        <div className="space-y-6">
          {/* File Meta Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-primary" />
              <div>
                <p className="font-semibold text-foreground text-sm">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)} · {file.pageCount} page{file.pageCount === 1 ? "" : "s"} · {Math.round(pw)} × {Math.round(ph)} pt
                </p>
              </div>
            </div>
            <button
              onClick={handleReset}
              className="text-xs font-medium text-muted-foreground hover:text-destructive transition"
            >
              Change File
            </button>
          </div>

          {/* Privacy & Cropping Notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle p-3.5 text-xs text-muted-foreground">
            <ShieldAlert className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" />
            <span>
              <strong>Cropping notice:</strong> Cropping adjusts the visible boundary (CropBox) for viewing and printing. Trimmed content may remain in the underlying stream. To irreversibly erase sensitive text or graphics, use the <strong>Redact PDF</strong> tool.
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Crop Margin Controls */}
            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Sliders className="h-3.5 w-3.5" /> Margin Controls
                  </h4>
                  {/* Units Toggle */}
                  <div className="flex rounded-md border border-border bg-surface-subtle p-0.5 text-[11px]">
                    {(["pt", "mm", "in"] as const).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUnit(u)}
                        className={`px-2 py-0.5 rounded uppercase font-medium transition ${
                          unit === u
                            ? "bg-surface text-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4 Margins Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-muted-foreground mb-1">Top Margin ({unit})</label>
                    <input
                      type="number"
                      min={0}
                      value={fromPt(marginsPt.top, unit)}
                      onChange={(e) => handleMarginChange("top", parseFloat(e.target.value) || 0)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                  <div>
                    <label className="block text-muted-foreground mb-1">Bottom Margin ({unit})</label>
                    <input
                      type="number"
                      min={0}
                      value={fromPt(marginsPt.bottom, unit)}
                      onChange={(e) => handleMarginChange("bottom", parseFloat(e.target.value) || 0)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                  <div>
                    <label className="block text-muted-foreground mb-1">Left Margin ({unit})</label>
                    <input
                      type="number"
                      min={0}
                      value={fromPt(marginsPt.left, unit)}
                      onChange={(e) => handleMarginChange("left", parseFloat(e.target.value) || 0)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                  <div>
                    <label className="block text-muted-foreground mb-1">Right Margin ({unit})</label>
                    <input
                      type="number"
                      min={0}
                      value={fromPt(marginsPt.right, unit)}
                      onChange={(e) => handleMarginChange("right", parseFloat(e.target.value) || 0)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="pt-2 border-t border-border">
                  <label className="block text-[11px] text-muted-foreground mb-1.5">Quick Trim Presets</label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMarginsPt({ top: 18, bottom: 18, left: 18, right: 18 })}
                      className="rounded border border-border px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      Light (0.25 in)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMarginsPt({ top: 36, bottom: 36, left: 36, right: 36 })}
                      className="rounded border border-border px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      Medium (0.5 in)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMarginsPt({ top: 72, bottom: 72, left: 72, right: 72 })}
                      className="rounded border border-border px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      Heavy (1.0 in)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMarginsPt({ top: 0, bottom: 0, left: 0, right: 0 })}
                      className="rounded border border-border px-2 py-1 text-[11px] text-destructive hover:underline"
                    >
                      Reset 0
                    </button>
                  </div>
                </div>
              </div>

              {/* Page Scope Settings */}
              <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Pages to Crop
                </h4>
                <div className="flex gap-4 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="crop-scope"
                      checked={applyMode === "all"}
                      onChange={() => setApplyMode("all")}
                      className="text-primary focus:ring-ring"
                    />
                    <span className="text-foreground">All {file.pageCount} pages</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="crop-scope"
                      checked={applyMode === "custom"}
                      onChange={() => setApplyMode("custom")}
                      className="text-primary focus:ring-ring"
                    />
                    <span className="text-foreground">Selected pages</span>
                  </label>
                </div>

                {applyMode === "custom" && (
                  <div className="pt-2">
                    <label className="block text-[11px] text-muted-foreground mb-1">
                      Page list or ranges (e.g. 1, 3-5)
                    </label>
                    <input
                      type="text"
                      value={pageRange}
                      onChange={(e) => setPageRange(e.target.value)}
                      placeholder="e.g. 1, 3-5"
                      className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                )}
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={handleCrop}
                disabled={isProcessing}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-action-primary px-6 py-3 text-sm font-semibold text-action-primary-text shadow-sm transition hover:opacity-90 disabled:opacity-50 w-full"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Cropping PDF…</span>
                  </>
                ) : (
                  <>
                    <CropIcon className="h-4 w-4" />
                    <span>Apply Crop &amp; Download</span>
                  </>
                )}
              </button>
            </div>

            {/* Right Column: Interactive Visual Crop Canvas */}
            <div className="lg:col-span-7 rounded-xl border border-border bg-surface-subtle p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-foreground">
                <span className="font-semibold flex items-center gap-1.5">
                  <CropIcon className="h-3.5 w-3.5 text-primary" /> Visual Crop Preview
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1 rounded border border-border bg-surface hover:bg-surface-raised disabled:opacity-40"
                    title="Previous page"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span>
                    Page {currentPage} of {file.pageCount}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= file.pageCount}
                    onClick={() => setCurrentPage((p) => Math.min(file.pageCount, p + 1))}
                    className="p-1 rounded border border-border bg-surface hover:bg-surface-raised disabled:opacity-40"
                    title="Next page"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Canvas viewport with visual crop box */}
              <div className="relative flex justify-center overflow-auto max-h-[620px] rounded-lg border border-border bg-white shadow-sm p-2">
                <div className="relative inline-block">
                  <canvas ref={canvasRef} className="max-w-full h-auto object-contain block" />

                  {/* Shaded margin overlays around the crop box */}
                  {/* Top shade */}
                  <div
                    style={{ position: "absolute", top: 0, left: 0, right: 0, height: `${topPct}%` }}
                    className="bg-black/40 pointer-events-none"
                  />
                  {/* Bottom shade */}
                  <div
                    style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: `${bottomPct}%` }}
                    className="bg-black/40 pointer-events-none"
                  />
                  {/* Left shade */}
                  <div
                    style={{
                      position: "absolute",
                      top: `${topPct}%`,
                      bottom: `${bottomPct}%`,
                      left: 0,
                      width: `${leftPct}%`,
                    }}
                    className="bg-black/40 pointer-events-none"
                  />
                  {/* Right shade */}
                  <div
                    style={{
                      position: "absolute",
                      top: `${topPct}%`,
                      bottom: `${bottomPct}%`,
                      right: 0,
                      width: `${rightPct}%`,
                    }}
                    className="bg-black/40 pointer-events-none"
                  />

                  {/* Active Crop Box Boundary */}
                  <div
                    style={{
                      position: "absolute",
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${cropWPct}%`,
                      height: `${cropHPct}%`,
                    }}
                    className="border-2 border-primary border-dashed pointer-events-none shadow-sm"
                  >
                    <div className="absolute top-1 left-1 bg-primary text-primary-foreground text-[10px] font-semibold px-1.5 py-0.5 rounded shadow">
                      Crop Area
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground text-center">
                The highlighted rectangle represents the visible cropped area. Adjust margins on the left to trim.
              </p>
            </div>
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
