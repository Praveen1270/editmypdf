"use client";

import { useState } from "react";
import { AlignJustify, Loader2, FileText, ArrowRight } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { PdfPagePreview } from "@/components/pdf/PdfPagePreview";
import { addHeadersFooters, HeaderFooterSlots } from "@/lib/pdf/headers-footers";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

const VARIABLES = ["{page}", "{pages}", "{date}", "{filename}"];

function previewExpand(
  val: string | undefined,
  page: number,
  total: number,
  filename: string
): string {
  if (!val) return "";
  const date = new Date().toLocaleDateString();
  return val
    .replace(/\{page\}/g, String(page))
    .replace(/\{pages\}/g, String(total))
    .replace(/\{date\}/g, date)
    .replace(/\{filename\}/g, filename);
}

export default function HeadersFootersPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    pageCount: number;
    bytes: Uint8Array;
  } | null>(null);
  const [previewPage, setPreviewPage] = useState(0);
  const [tab, setTab] = useState<"content" | "style">("content");
  const [enableHeader, setEnableHeader] = useState(true);
  const [enableFooter, setEnableFooter] = useState(true);
  const [slots, setSlots] = useState<HeaderFooterSlots>({
    headerRight: "{date}",
    footerCenter: "Page {page} of {pages}",
  });
  const [focusedSlot, setFocusedSlot] = useState<keyof HeaderFooterSlots>("footerCenter");
  const [fontSize, setFontSize] = useState(9);
  const [margin, setMargin] = useState(30);
  const [colorHex, setColorHex] = useState("#444444");
  const [skipFirst, setSkipFirst] = useState(false);
  const [startNumber, setStartNumber] = useState(1);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const f = files[0];
    setErrorMessage(null);
    setResultBytes(null);
    try {
      const buf = await f.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const info = await getPdfInfo(bytes);
      setFile({ name: f.name, size: f.size, pageCount: info.pageCount, bytes });
      setPreviewPage(0);
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "Invalid file"}`);
    }
  };

  const activeSlots: HeaderFooterSlots = {
    headerLeft: enableHeader ? slots.headerLeft : "",
    headerCenter: enableHeader ? slots.headerCenter : "",
    headerRight: enableHeader ? slots.headerRight : "",
    footerLeft: enableFooter ? slots.footerLeft : "",
    footerCenter: enableFooter ? slots.footerCenter : "",
    footerRight: enableFooter ? slots.footerRight : "",
  };

  const handleRun = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const bytes = await addHeadersFooters(file.bytes, {
        slots: activeSlots,
        fontSize,
        margin,
        color: colorHex,
        skipFirstPage: skipFirst,
        startNumber,
        filename: file.name,
      });
      setResultBytes(bytes);
    } catch (err: any) {
      setErrorMessage(`Failed: ${err?.message || "Unknown error"}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = (customFilename?: string) => {
    if (!resultBytes || !file) return;
    downloadBytes(
      resultBytes,
      customFilename || file.name.replace(/\.pdf$/i, "") + "-headers-footers.pdf",
      "application/pdf"
    );
  };

  const handleReset = () => {
    setFile(null);
    setResultBytes(null);
    setErrorMessage(null);
    setPreviewPage(0);
  };

  const insertToken = (token: string) => {
    setSlots((prev) => ({
      ...prev,
      [focusedSlot]: `${prev[focusedSlot] || ""}${token}`,
    }));
  };

  const slotInput = (key: keyof HeaderFooterSlots, label: string, disabled: boolean) => (
    <div>
      <label className="mb-1 block text-[11px] font-medium text-muted-foreground">{label}</label>
      <input
        type="text"
        disabled={disabled}
        value={slots[key] || ""}
        onFocus={() => setFocusedSlot(key)}
        onChange={(e) => setSlots({ ...slots, [key]: e.target.value })}
        placeholder={label}
        className="h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-2 text-xs text-foreground disabled:opacity-40 focus:outline-none focus:ring-1 focus:ring-ring"
      />
    </div>
  );

  const pageNum = previewPage + startNumber;
  const skipped = skipFirst && previewPage === 0;

  return (
    <ToolPageLayout
      toolId="headers-footers"
      toolName="Headers & Footers"
      description="Add custom text, dates, filenames, and page numbers to page margins with a live preview."
    >
      {resultBytes && file ? (
        <ResultCard
          filename={file.name.replace(/\.pdf$/i, "") + "-headers-footers.pdf"}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          notes="Headers and footers stamped locally onto your PDF."
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF here"
          subtitle="or browse to add headers & footers"
          onFilesSelected={handleFileSelected}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
          {/* Left: Live PDF Preview */}
          <PdfPagePreview
            pdfBytes={file.bytes}
            pageCount={file.pageCount}
            pageIndex={previewPage}
            onPageChange={setPreviewPage}
            title="Live Preview"
          >
            {!skipped ? (
              <div
                style={{
                  color: colorHex,
                  fontSize: `${Math.max(8, Math.round(fontSize * 0.85))}px`,
                  paddingTop: `${Math.max(8, Math.round(margin * 0.5))}px`,
                  paddingBottom: `${Math.max(8, Math.round(margin * 0.5))}px`,
                }}
                className="flex h-full w-full flex-col justify-between px-4 font-sans"
              >
                <div className="grid grid-cols-3 gap-2">
                  <span className="truncate text-left">
                    {previewExpand(activeSlots.headerLeft, pageNum, file.pageCount, file.name)}
                  </span>
                  <span className="truncate text-center">
                    {previewExpand(activeSlots.headerCenter, pageNum, file.pageCount, file.name)}
                  </span>
                  <span className="truncate text-right">
                    {previewExpand(activeSlots.headerRight, pageNum, file.pageCount, file.name)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="truncate text-left">
                    {previewExpand(activeSlots.footerLeft, pageNum, file.pageCount, file.name)}
                  </span>
                  <span className="truncate text-center">
                    {previewExpand(activeSlots.footerCenter, pageNum, file.pageCount, file.name)}
                  </span>
                  <span className="truncate text-right">
                    {previewExpand(activeSlots.footerRight, pageNum, file.pageCount, file.name)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex h-full w-full items-end justify-center p-4">
                <span className="rounded-full bg-chart-1/10 px-2.5 py-0.5 text-[10px] font-medium text-warning-text">
                  Page 1 skipped
                </span>
              </div>
            )}
          </PdfPagePreview>

          {/* Right: Action Card + Content/Style Tabs */}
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
                onClick={handleRun}
                disabled={isProcessing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-xs transition hover:brightness-95 disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Applying…</span>
                  </>
                ) : (
                  <>
                    <AlignJustify className="h-4 w-4" />
                    <span>Apply Headers & Footers</span>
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
              {/* Tabs */}
              <div className="grid grid-cols-2 rounded-xl border border-border bg-surface-subtle/60 p-1">
                {(["content", "style"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`rounded-lg py-1.5 text-xs font-semibold capitalize transition ${
                      tab === t
                        ? "bg-surface text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {tab === "content" ? (
                <div className="space-y-4">
                  {/* Header section */}
                  <div className="space-y-2.5 rounded-xl border border-border p-3">
                    <label className="flex cursor-pointer items-center justify-between text-xs font-semibold text-foreground">
                      <span>Header</span>
                      <input
                        type="checkbox"
                        checked={enableHeader}
                        onChange={(e) => setEnableHeader(e.target.checked)}
                        className="rounded border-border accent-primary"
                      />
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {slotInput("headerLeft", "Left", !enableHeader)}
                      {slotInput("headerCenter", "Center", !enableHeader)}
                      {slotInput("headerRight", "Right", !enableHeader)}
                    </div>
                  </div>

                  {/* Footer section */}
                  <div className="space-y-2.5 rounded-xl border border-border p-3">
                    <label className="flex cursor-pointer items-center justify-between text-xs font-semibold text-foreground">
                      <span>Footer</span>
                      <input
                        type="checkbox"
                        checked={enableFooter}
                        onChange={(e) => setEnableFooter(e.target.checked)}
                        className="rounded border-border accent-primary"
                      />
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {slotInput("footerLeft", "Left", !enableFooter)}
                      {slotInput("footerCenter", "Center", !enableFooter)}
                      {slotInput("footerRight", "Right", !enableFooter)}
                    </div>
                  </div>

                  {/* Variable insert chips */}
                  <div>
                    <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                      Click to insert variable into active field
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {VARIABLES.map((token) => (
                        <button
                          key={token}
                          type="button"
                          onClick={() => insertToken(token)}
                          className="rounded-lg border border-border bg-surface-subtle/60 px-2 py-1 font-mono text-[11px] font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
                        >
                          {token}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-foreground">Font size</label>
                      <input
                        type="number"
                        min={6}
                        max={24}
                        value={fontSize}
                        onChange={(e) => setFontSize(Number(e.target.value) || 9)}
                        className="mt-1 h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-2 text-xs text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-foreground">Margin (pt)</label>
                      <input
                        type="number"
                        min={12}
                        max={96}
                        value={margin}
                        onChange={(e) => setMargin(Number(e.target.value) || 30)}
                        className="mt-1 h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-2 text-xs text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-foreground">Start #</label>
                      <input
                        type="number"
                        min={1}
                        value={startNumber}
                        onChange={(e) => setStartNumber(Number(e.target.value) || 1)}
                        className="mt-1 h-8 w-full rounded-lg border border-border bg-surface-subtle/50 px-2 text-xs text-foreground"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <span className="text-xs font-semibold text-foreground">Text color</span>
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

                  <label className="flex cursor-pointer items-center gap-2 border-t border-border pt-3 text-xs font-medium text-foreground">
                    <input
                      type="checkbox"
                      checked={skipFirst}
                      onChange={(e) => setSkipFirst(e.target.checked)}
                      className="rounded border-border accent-primary"
                    />
                    <span>Skip first page (cover page)</span>
                  </label>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
