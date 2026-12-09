"use client";

import { useState } from "react";
import { Hash, Loader2, FileText, ArrowRight } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { PdfPagePreview } from "@/components/pdf/PdfPagePreview";
import {
  addPageNumbers,
  PositionVertical,
  AlignmentHorizontal,
} from "@/lib/pdf/page-numbers";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

const FORMAT_PRESETS = [
  { label: "1, 2, 3", value: "{n}" },
  { label: "Page 1", value: "Page {n}" },
  { label: "Page 1 of N", value: "Page {n} of {total}" },
  { label: "1 / N", value: "{n} / {total}" },
];

const POSITION_GRID: { pos: PositionVertical; align: AlignmentHorizontal; label: string }[] = [
  { pos: "top", align: "left", label: "Top left" },
  { pos: "top", align: "center", label: "Top center" },
  { pos: "top", align: "right", label: "Top right" },
  { pos: "bottom", align: "left", label: "Bottom left" },
  { pos: "bottom", align: "center", label: "Bottom center" },
  { pos: "bottom", align: "right", label: "Bottom right" },
];

export default function AddPageNumbersPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);

  const [previewPage, setPreviewPage] = useState(0);
  const [position, setPosition] = useState<PositionVertical>("bottom");
  const [alignment, setAlignment] = useState<AlignmentHorizontal>("center");
  const [formatTemplate, setFormatTemplate] = useState("Page {n} of {total}");
  const [startNumber, setStartNumber] = useState(1);
  const [fontSize, setFontSize] = useState(11);
  const [margin, setMargin] = useState(30);
  const [skipFirstPage, setSkipFirstPage] = useState(false);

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

  const handleApplyNumbers = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const bytes = await addPageNumbers(file.bytes, {
        position,
        alignment,
        format: formatTemplate,
        startNumber,
        fontSize,
        margin,
        skipFirstPage,
      });
      setResultBytes(bytes);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to add page numbers.");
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
      downloadBytes(resultBytes, customFilename || (file ? `numbered-${file.name}` : "numbered.pdf"));
    }
  };

  const displayPageNum = previewPage + startNumber;
  const totalLabel = file ? file.pageCount : 10;
  const liveLabel = formatTemplate
    .replace(/\{n\}/g, String(displayPageNum))
    .replace(/\{total\}/g, String(totalLabel));
  const previewSkipped = skipFirstPage && previewPage === 0;

  return (
    <ToolPageLayout
      toolId="page-numbers"
      toolName="Page Numbers"
      description="Add customizable page numbering to your PDF with live placement preview and cover-page exclusion."
    >
      {resultBytes ? (
        <ResultCard
          filename={file ? `numbered-${file.name}` : "numbered.pdf"}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          notes={`Added page numbers across ${file?.pageCount} pages.`}
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF file here"
          subtitle="or browse to select a document to number"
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
            {!previewSkipped ? (
              <div
                style={{
                  paddingTop: `${Math.max(8, Math.round(margin * 0.55))}px`,
                  paddingBottom: `${Math.max(8, Math.round(margin * 0.55))}px`,
                  paddingLeft: "18px",
                  paddingRight: "18px",
                }}
                className={`flex h-full w-full ${
                  position === "top" ? "items-start" : "items-end"
                } ${
                  alignment === "left"
                    ? "justify-start"
                    : alignment === "center"
                      ? "justify-center"
                      : "justify-end"
                }`}
              >
                <span
                  style={{ fontSize: `${Math.max(8, Math.round(fontSize * 0.78))}px` }}
                  className="rounded bg-white/85 px-1.5 py-0.5 font-mono font-medium text-neutral-900 shadow-2xs ring-1 ring-primary/30"
                >
                  {liveLabel}
                </span>
              </div>
            ) : (
              <div className="flex h-full w-full items-end justify-center p-4">
                <span className="rounded-full bg-chart-1/10 px-2.5 py-0.5 text-[10px] font-medium text-warning-text">
                  Page 1 skipped
                </span>
              </div>
            )}
          </PdfPagePreview>

          {/* Right: Action Card + Controls */}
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
                onClick={handleApplyNumbers}
                disabled={isProcessing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-xs transition hover:brightness-95 disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Adding numbers…</span>
                  </>
                ) : (
                  <>
                    <Hash className="h-4 w-4" />
                    <span>Add Numbers</span>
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
              {/* 6-dot Position Grid */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-2">Position</label>
                <div className="rounded-xl border border-border bg-surface-subtle/40 p-3">
                  <div className="grid grid-cols-3 gap-2">
                    {POSITION_GRID.map((cell) => {
                      const active = position === cell.pos && alignment === cell.align;
                      return (
                        <button
                          key={`${cell.pos}-${cell.align}`}
                          type="button"
                          title={cell.label}
                          aria-label={cell.label}
                          aria-pressed={active}
                          onClick={() => {
                            setPosition(cell.pos);
                            setAlignment(cell.align);
                          }}
                          className={`flex h-9 items-center justify-center rounded-lg border text-[11px] font-medium transition ${
                            active
                              ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                              : "border-border bg-surface text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                          }`}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              active ? "bg-primary-foreground" : "bg-muted-foreground/50"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Format pills */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">Format</label>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  {FORMAT_PRESETS.map((p) => {
                    const active = formatTemplate === p.value;
                    return (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => setFormatTemplate(p.value)}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={formatTemplate}
                  onChange={(e) => setFormatTemplate(e.target.value)}
                  placeholder="Page {n} of {total}"
                  className="h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-foreground">Start at</label>
                  <input
                    type="number"
                    min={1}
                    value={startNumber}
                    onChange={(e) => setStartNumber(parseInt(e.target.value, 10) || 1)}
                    className="mt-1 h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-2 text-xs text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-foreground">Size (pt)</label>
                  <input
                    type="number"
                    min={8}
                    max={24}
                    value={fontSize}
                    onChange={(e) => setFontSize(parseInt(e.target.value, 10) || 11)}
                    className="mt-1 h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-2 text-xs text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-foreground">Margin</label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={margin}
                    onChange={(e) => setMargin(parseInt(e.target.value, 10) || 30)}
                    className="mt-1 h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-2 text-xs text-foreground"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 border-t border-border pt-3 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={skipFirstPage}
                  onChange={(e) => setSkipFirstPage(e.target.checked)}
                  className="rounded border-border accent-primary"
                />
                <span>Skip cover page (page 1)</span>
              </label>
            </div>
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
