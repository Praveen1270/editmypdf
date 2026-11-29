"use client";

import { useState } from "react";
import { Stamp, Loader2, FileText, ArrowRight } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { PdfPagePreview } from "@/components/pdf/PdfPagePreview";
import { addWatermark, WatermarkPreset } from "@/lib/pdf/watermark";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function WatermarkPdfPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);

  const [previewPage, setPreviewPage] = useState(0);
  const [text, setText] = useState("CONFIDENTIAL");
  const [preset, setPreset] = useState<WatermarkPreset>("diagonal");
  const [opacity, setOpacity] = useState(0.25);
  const [fontSize, setFontSize] = useState(48);
  const [rotation, setRotation] = useState(45);
  const [colorHex, setColorHex] = useState("#bc452b");
  const [allPages, setAllPages] = useState(true);
  const [pageRangeStr, setPageRangeStr] = useState("");

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);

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
      setPreviewPage(0);
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "File error"}`);
    }
  };

  const handleApplyPreset = (p: WatermarkPreset) => {
    setPreset(p);
    if (p === "diagonal") {
      setRotation(45);
      setFontSize(48);
    } else if (p === "center") {
      setRotation(0);
      setFontSize(48);
    } else if (p === "footer") {
      setRotation(0);
      setFontSize(14);
    }
  };

  const handleApplyWatermark = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const bytes = await addWatermark(file.bytes, {
        text,
        preset,
        opacity,
        fontSize,
        rotation,
        allPages,
        pageRangeStr: allPages ? undefined : pageRangeStr,
        colorHex,
      });
      setResultBytes(bytes);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to add watermark.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setResultBytes(null);
    setErrorMessage(null);
    setPreviewPage(0);
  };

  const handleDownload = (customFilename?: string) => {
    if (resultBytes) {
      downloadBytes(resultBytes, customFilename || (file ? `watermarked-${file.name}` : "watermarked.pdf"));
    }
  };

  return (
    <ToolPageLayout
      toolId="watermark"
      toolName="Add Watermark"
      description="Stamp customizable text watermarks across every page or selected ranges with a live PDF preview."
    >
      {resultBytes ? (
        <ResultCard
          filename={file ? `watermarked-${file.name}` : "watermarked.pdf"}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          notes={`Successfully stamped watermark "${text}" onto PDF.`}
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF file here"
          subtitle="or browse to select a document to watermark"
          onFilesSelected={handleFileSelected}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
          {/* Left: Live PDF Preview */}
          <PdfPagePreview
            pdfBytes={file.bytes}
            pageCount={file.pageCount}
            pageIndex={previewPage}
            onPageChange={setPreviewPage}
            title="Live Preview"
          >
            <div
              className={`flex h-full w-full p-4 ${
                preset === "footer" ? "items-end justify-center pb-5" : "items-center justify-center"
              }`}
            >
              <span
                style={{
                  color: colorHex,
                  opacity,
                  transform: `rotate(${preset === "footer" ? 0 : -rotation}deg)`,
                  fontSize: `${Math.max(10, Math.round(fontSize * 0.62))}px`,
                }}
                className="select-none text-center font-bold tracking-wider transition-all"
              >
                {text || "WATERMARK"}
              </span>
            </div>
          </PdfPagePreview>

          {/* Right: Action Card & Settings */}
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
                onClick={handleApplyWatermark}
                disabled={isProcessing || !text.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-xs transition hover:brightness-95 disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Applying watermark…</span>
                  </>
                ) : (
                  <>
                    <Stamp className="h-4 w-4" />
                    <span>Apply Watermark</span>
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
                <label className="block text-xs font-semibold text-foreground">Watermark text</label>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="e.g. CONFIDENTIAL, DRAFT"
                  className="mt-1.5 h-9 w-full rounded-xl border border-border bg-surface-subtle/50 px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground">Pattern preset</label>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ["diagonal", "Diagonal"],
                      ["center", "Centered"],
                      ["footer", "Footer"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleApplyPreset(id)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                        preset === id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-foreground">Opacity</span>
                    <span className="font-mono text-muted-foreground">{Math.round(opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={opacity}
                    onChange={(e) => setOpacity(parseFloat(e.target.value))}
                    className="mt-1.5 w-full accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-foreground">Font size</span>
                    <span className="font-mono text-muted-foreground">{fontSize} pt</span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={96}
                    step={2}
                    value={fontSize}
                    onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                    className="mt-1.5 w-full accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-foreground">Angle</span>
                    <span className="font-mono text-muted-foreground">{rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min={-90}
                    max={90}
                    step={5}
                    value={rotation}
                    disabled={preset === "footer"}
                    onChange={(e) => setRotation(parseInt(e.target.value, 10))}
                    className="mt-1.5 w-full accent-primary disabled:opacity-40"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-xs font-semibold text-foreground">Color</span>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface-subtle/50 px-2.5 py-1">
                  <input
                    type="color"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="font-mono text-[11px] text-muted-foreground">{colorHex}</span>
                </label>
              </div>

              <div className="border-t border-border pt-3 space-y-2">
                <div className="flex items-center gap-4 text-xs">
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="radio"
                      name="wmPages"
                      checked={allPages}
                      onChange={() => setAllPages(true)}
                      className="accent-primary"
                    />
                    <span>All pages</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="radio"
                      name="wmPages"
                      checked={!allPages}
                      onChange={() => setAllPages(false)}
                      className="accent-primary"
                    />
                    <span>Custom range</span>
                  </label>
                </div>
                {!allPages && (
                  <input
                    type="text"
                    value={pageRangeStr}
                    onChange={(e) => setPageRangeStr(e.target.value)}
                    placeholder="e.g. 1-3, 5"
                    className="h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
