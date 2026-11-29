"use client";

import { useState } from "react";
import { AlertCircle, BookOpen, FileText, Loader2, Scissors } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { exportSplitSectionsZip, findBookmarkSplitPoints, SplitSectionPreview } from "@/lib/pdf/split-advanced";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function SplitPdfByBookmarksPage() {
  const [file, setFile] = useState<{ name: string; size: number; bytes: Uint8Array; pageCount: number } | null>(null);
  const [maxLevel, setMaxLevel] = useState<1 | 2>(1);
  const [sections, setSections] = useState<SplitSectionPreview[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [zipBytes, setZipBytes] = useState<Uint8Array | null>(null);

  const scanBookmarks = async (bytes: Uint8Array, level: 1 | 2) => {
    setIsScanning(true);
    setErrorMessage(null);
    try {
      const found = await findBookmarkSplitPoints(bytes, level);
      setSections(found);
      if (found.length === 0) {
        setErrorMessage("No outline bookmarks were found in this PDF. Try Split PDF or Split PDF by Text instead.");
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to read PDF bookmarks.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setZipBytes(null);
    const f = files[0];
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const info = await getPdfInfo(bytes);
      setFile({ name: f.name, size: f.size, bytes, pageCount: info.pageCount });
      await scanBookmarks(bytes, maxLevel);
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "Invalid PDF"}`);
    }
  };

  const handleExport = async () => {
    if (!file || sections.length === 0) return;
    setIsExporting(true);
    setErrorMessage(null);
    try {
      const zip = await exportSplitSectionsZip(file.bytes, sections, file.name);
      setZipBytes(zip);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to split by bookmarks.");
    } finally {
      setIsExporting(false);
    }
  };

  const reset = () => {
    setFile(null);
    setSections([]);
    setZipBytes(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="split-by-bookmarks"
      toolName="Split PDF by Bookmarks"
      description="Turn each chapter or bookmarked section in your PDF outline into its own PDF file."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {zipBytes && file ? (
        <ResultCard
          filename={file.name.replace(/\.pdf$/i, "") + "-chapters.zip"}
          filesize={zipBytes.byteLength}
          fileExtension=".zip"
          notes={`Exported ${sections.length} bookmarked chapters into ZIP.`}
          onDownload={(n) => downloadBytes(zipBytes, n || "chapters.zip", "application/zip")}
          onReset={reset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop a bookmarked PDF"
          subtitle="Reads embedded outline bookmarks locally"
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
                  {formatFileSize(file.size)} · {file.pageCount} pages
                </p>
              </div>
            </div>
            <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-destructive">
              Change file
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-foreground">Bookmark depth:</span>
            {([1, 2] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setMaxLevel(lvl);
                  void scanBookmarks(file.bytes, lvl);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  maxLevel === lvl
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-muted-foreground"
                }`}
              >
                {lvl === 1 ? "Top-level chapters" : "Include sub-sections"}
              </button>
            ))}
          </div>

          {isScanning ? (
            <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>Reading bookmark tree…</span>
            </div>
          ) : sections.length > 0 ? (
            <div className="space-y-4">
              <div className="max-h-72 overflow-y-auto divide-y divide-border rounded-xl border border-border">
                {sections.map((s, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-2.5 text-xs">
                    <span className="flex items-center gap-2 font-medium text-foreground truncate pr-4">
                      <BookOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="truncate">{s.title}</span>
                    </span>
                    <span className="text-muted-foreground shrink-0">
                      Pages {s.startPage}–{s.endPage}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={isExporting}
                onClick={handleExport}
                className="primary-button w-full"
              >
                {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scissors className="h-4 w-4" />}
                <span>Split into {sections.length} Chapter PDFs</span>
              </button>
            </div>
          ) : null}
        </div>
      )}
    </ToolPageLayout>
  );
}
