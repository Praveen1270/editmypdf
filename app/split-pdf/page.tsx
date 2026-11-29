"use client";

import { useState } from "react";
import {
  Scissors,
  Loader2,
  FileText,
  ArrowRight,
  BookOpen,
  Search,
  SplitSquareVertical,
  HardDrive,
} from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { PageThumbnailGrid } from "@/components/pdf/PageThumbnailGrid";
import { splitPDF, SplitMode, parsePageRangeString } from "@/lib/pdf/split";
import {
  findBookmarkSplitPoints,
  findTextSplitPoints,
  exportSplitSectionsZip,
  splitPdfInHalf,
  splitPdfBySize,
  SplitSectionPreview,
} from "@/lib/pdf/split-advanced";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

type SplitTab = "pages" | "size" | "half" | "chapter" | "text";

export default function SplitPdfPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);

  const [tab, setTab] = useState<SplitTab>("pages");

  // Tab 1: By pages
  const [mode, setMode] = useState<SplitMode>("extract-single");
  const [rangeInput, setRangeInput] = useState("1");
  const [showPickerGrid, setShowPickerGrid] = useState(false);

  // Tab 2: By size
  const [maxMb, setMaxMb] = useState<number>(2);

  // Tab 3: In half
  const [halfMode, setHalfMode] = useState<"midpoint" | "slice-vertical" | "slice-horizontal">("midpoint");

  // Tab 4: By chapter / Tab 5: By text
  const [maxLevel, setMaxLevel] = useState<1 | 2>(1);
  const [textQuery, setTextQuery] = useState("Chapter");
  const [useRegex, setUseRegex] = useState(false);
  const [sections, setSections] = useState<SplitSectionPreview[] | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{
    bytes: Uint8Array;
    filename: string;
    type: "pdf" | "zip";
    notes: string;
  } | null>(null);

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
      setRangeInput(info.pageCount > 1 ? `1-${Math.min(3, info.pageCount)}` : "1");
      setSections(null);
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "File error"}`);
    }
  };

  const selectedIndicesFromRange = (): number[] => {
    if (!file) return [];
    try {
      return parsePageRangeString(rangeInput, file.pageCount);
    } catch {
      return [];
    }
  };

  const toggleGridPage = (pageIdx: number) => {
    const current = new Set(selectedIndicesFromRange());
    if (current.has(pageIdx)) current.delete(pageIdx);
    else current.add(pageIdx);
    const sorted = Array.from(current).sort((a, b) => a - b);
    setRangeInput(sorted.map((i) => i + 1).join(", ") || "1");
  };

  const handleScanSections = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const found =
        tab === "chapter"
          ? await findBookmarkSplitPoints(file.bytes, maxLevel)
          : await findTextSplitPoints(file.bytes, textQuery, { useRegex });
      setSections(found);
      if (found.length === 0) {
        setErrorMessage(
          tab === "chapter"
            ? "No outline bookmarks found in this PDF."
            : `No pages matched "${textQuery}".`
        );
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to scan document.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSplit = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      if (tab === "pages") {
        if (mode !== "split-all") {
          parsePageRangeString(rangeInput, file.pageCount);
        }
        const res = await splitPDF(file.bytes, file.name, mode, rangeInput, (curr, total) => {
          setProgress({ current: curr, total });
        });
        setResult({
          bytes: res.bytes,
          filename: res.filename,
          type: res.type,
          notes:
            res.type === "zip"
              ? `Packaged ${res.count} separated PDF files into a ZIP archive.`
              : `Extracted ${res.count} selected page(s) into one PDF.`,
        });
      } else if (tab === "size") {
        const res = await splitPdfBySize(
          file.bytes,
          Math.max(0.05, maxMb) * 1024 * 1024,
          file.name,
          (curr, total) => setProgress({ current: curr, total })
        );
        setResult({
          bytes: res.zipBytes,
          filename: file.name.replace(/\.pdf$/i, "") + "-by-size.zip",
          type: "zip",
          notes: `Split into ${res.parts.length} ZIP parts under ~${maxMb} MB each.`,
        });
      } else if (tab === "half") {
        const res = await splitPdfInHalf(file.bytes, halfMode, file.name);
        setResult(res);
      } else {
        const list =
          sections && sections.length > 0
            ? sections
            : tab === "chapter"
              ? await findBookmarkSplitPoints(file.bytes, maxLevel)
              : await findTextSplitPoints(file.bytes, textQuery, { useRegex });
        if (list.length === 0) {
          throw new Error(
            tab === "chapter"
              ? "No chapters/bookmarks detected in this PDF."
              : `No pages matched "${textQuery}".`
          );
        }
        const zipBytes = await exportSplitSectionsZip(file.bytes, list, file.name);
        setResult({
          bytes: zipBytes,
          filename: file.name.replace(/\.pdf$/i, "") + `-${tab}-split.zip`,
          type: "zip",
          notes: `Split into ${list.length} section PDFs inside a ZIP archive.`,
        });
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to split PDF.");
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleReset = () => {
    setFile(null);
    setResult(null);
    setErrorMessage(null);
    setSections(null);
    setShowPickerGrid(false);
  };

  const handleDownload = (customFilename?: string) => {
    if (!result) return;
    downloadBytes(
      result.bytes,
      customFilename || result.filename,
      result.type === "zip" ? "application/zip" : "application/pdf"
    );
  };

  return (
    <ToolPageLayout
      toolId="split"
      toolName="Split PDF"
      description="Extract pages, split by size, slice spreads in half, or divide automatically by chapters or text."
    >
      {result ? (
        <ResultCard
          filename={result.filename}
          filesize={result.bytes.byteLength}
          pdfBytes={result.type === "pdf" ? result.bytes : undefined}
          fileExtension={result.type === "zip" ? ".zip" : ".pdf"}
          notes={result.notes}
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF file here"
          subtitle="or browse to select a document to split"
          onFilesSelected={handleFileSelected}
        />
      ) : (
        <div className="mx-auto max-w-3xl space-y-4">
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

          {/* Single-Card Unified Split Switcher */}
          <div className="rounded-2xl border border-border bg-surface p-5 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground mb-3">Choose how to split</h2>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5 rounded-xl border border-border bg-surface-subtle/60 p-1">
                {(
                  [
                    { id: "pages", label: "By pages", icon: Scissors },
                    { id: "size", label: "By size", icon: HardDrive },
                    { id: "half", label: "In half", icon: SplitSquareVertical },
                    { id: "chapter", label: "By chapter", icon: BookOpen },
                    { id: "text", label: "By text", icon: Search },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTab(t.id);
                        setErrorMessage(null);
                        setSections(null);
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                        active
                          ? "bg-surface text-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {tab === "pages" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      ["extract-single", "Extract into 1 PDF", "Selected pages combined in order."],
                      ["extract-separate", "Selected to ZIP", "Each selected page as its own PDF."],
                      ["split-all", `Split all (${file.pageCount})`, "Every page exported separately."],
                    ] as const
                  ).map(([id, title, desc]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMode(id)}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        mode === id
                          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                          : "border-border bg-surface-subtle/30 hover:border-foreground/30"
                      }`}
                    >
                      <p className="text-xs font-semibold text-foreground">{title}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">{desc}</p>
                    </button>
                  ))}
                </div>

                {mode !== "split-all" && (
                  <div className="space-y-3 rounded-xl border border-border bg-surface-subtle/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-foreground">
                        Page ranges <span className="font-normal text-muted-foreground">(e.g. 1-3, 5)</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPickerGrid((v) => !v)}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        {showPickerGrid ? "Hide page picker" : "Pick pages visually"}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={rangeInput}
                      onChange={(e) => setRangeInput(e.target.value)}
                      placeholder="1-3, 5"
                      className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    {showPickerGrid && (
                      <div className="pt-2">
                        <PageThumbnailGrid
                          pdfBytes={file.bytes}
                          pageCount={file.pageCount}
                          selectedPages={selectedIndicesFromRange()}
                          onToggleSelect={toggleGridPage}
                          selectable={true}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === "size" && (
              <div className="space-y-3 rounded-xl border border-border bg-surface-subtle/40 p-4">
                <p className="text-xs font-semibold text-foreground">Maximum size per output PDF</p>
                <div className="flex flex-wrap gap-2">
                  {[0.5, 1, 2, 5, 10].map((mb) => (
                    <button
                      key={mb}
                      type="button"
                      onClick={() => setMaxMb(mb)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        maxMb === mb
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                      }`}
                    >
                      {mb < 1 ? `${mb * 1000} KB` : `${mb} MB`}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <label className="text-xs text-muted-foreground">Custom (MB):</label>
                  <input
                    type="number"
                    min={0.1}
                    step={0.5}
                    value={maxMb}
                    onChange={(e) => setMaxMb(Math.max(0.1, parseFloat(e.target.value) || 1))}
                    className="h-8 w-24 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                  />
                </div>
              </div>
            )}

            {tab === "half" && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(
                  [
                    ["midpoint", "Document midpoint", "Split pages 1..N/2 and N/2+1..N into 2 PDFs."],
                    ["slice-vertical", "Slice vertically", "Cut double-page spreads into left & right pages."],
                    ["slice-horizontal", "Cut horizontally", "Cut each page into top & bottom halves."],
                  ] as const
                ).map(([id, title, desc]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setHalfMode(id)}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      halfMode === id
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-border bg-surface-subtle/30 hover:border-foreground/30"
                    }`}
                  >
                    <p className="text-xs font-semibold text-foreground">{title}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{desc}</p>
                  </button>
                ))}
              </div>
            )}

            {tab === "chapter" && (
              <div className="space-y-3 rounded-xl border border-border bg-surface-subtle/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-foreground">Bookmark depth:</span>
                    {([1, 2] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setMaxLevel(lvl)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                          maxLevel === lvl
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-surface text-foreground"
                        }`}
                      >
                        Level {lvl}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleScanSections}
                    disabled={isProcessing}
                    className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-subtle"
                  >
                    Scan chapters
                  </button>
                </div>
                {sections && sections.length > 0 && (
                  <ul className="max-h-40 space-y-1 overflow-y-auto pt-1 text-xs">
                    {sections.map((s, idx) => (
                      <li key={idx} className="flex justify-between rounded-lg bg-surface px-2.5 py-1.5 border border-border">
                        <span className="truncate font-medium">{s.title}</span>
                        <span className="font-mono text-muted-foreground">pp. {s.startPage}–{s.endPage}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {tab === "text" && (
              <div className="space-y-3 rounded-xl border border-border bg-surface-subtle/40 p-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={textQuery}
                    onChange={(e) => setTextQuery(e.target.value)}
                    placeholder="Text or header that starts each new section…"
                    className="h-9 flex-1 rounded-xl border border-border bg-surface px-3 text-xs text-foreground"
                  />
                  <button
                    type="button"
                    onClick={handleScanSections}
                    disabled={isProcessing || !textQuery.trim()}
                    className="rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-subtle"
                  >
                    Preview
                  </button>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={useRegex}
                    onChange={(e) => setUseRegex(e.target.checked)}
                    className="rounded border-border accent-primary"
                  />
                  <span>Match as regular expression</span>
                </label>
                {sections && sections.length > 0 && (
                  <ul className="max-h-40 space-y-1 overflow-y-auto pt-1 text-xs">
                    {sections.map((s, idx) => (
                      <li key={idx} className="flex justify-between rounded-lg bg-surface px-2.5 py-1.5 border border-border">
                        <span className="truncate font-medium">{s.title}</span>
                        <span className="font-mono text-muted-foreground">pp. {s.startPage}–{s.endPage}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {errorMessage && (
              <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                {errorMessage}
              </div>
            )}

            {isProcessing && (
              <div className="flex items-center justify-center gap-2 py-1 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>
                  Splitting PDF locally… {progress ? `(${progress.current} of ${progress.total})` : ""}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleSplit}
              disabled={isProcessing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-xs transition hover:brightness-95 disabled:opacity-50"
            >
              <Scissors className="h-4 w-4" />
              <span>Split PDF</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
