"use client";

import { useState } from "react";
import { AlertCircle, FileText, Loader2, Scissors, Search } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { exportSplitSectionsZip, findTextSplitPoints, SplitSectionPreview } from "@/lib/pdf/split-advanced";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function SplitPdfByTextPage() {
  const [file, setFile] = useState<{ name: string; size: number; bytes: Uint8Array; pageCount: number } | null>(null);
  const [query, setQuery] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [sections, setSections] = useState<SplitSectionPreview[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [zipBytes, setZipBytes] = useState<Uint8Array | null>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setSections(null);
    setZipBytes(null);
    const f = files[0];
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const info = await getPdfInfo(bytes);
      setFile({ name: f.name, size: f.size, bytes, pageCount: info.pageCount });
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "Invalid PDF"}`);
    }
  };

  const handleFind = async () => {
    if (!file || !query.trim()) {
      setErrorMessage("Enter a text phrase or pattern to split on.");
      return;
    }
    setIsSearching(true);
    setErrorMessage(null);
    try {
      const found = await findTextSplitPoints(file.bytes, query, { caseSensitive, useRegex });
      if (found.length === 0) {
        setErrorMessage(`No pages matched "${query}". If this is a scanned PDF, run Searchable PDF (OCR) first.`);
        setSections(null);
      } else {
        setSections(found);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Text search failed.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleExport = async () => {
    if (!file || !sections || sections.length === 0) return;
    setIsExporting(true);
    setErrorMessage(null);
    try {
      const zip = await exportSplitSectionsZip(file.bytes, sections, file.name);
      setZipBytes(zip);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to export split ZIP.");
    } finally {
      setIsExporting(false);
    }
  };

  const reset = () => {
    setFile(null);
    setSections(null);
    setZipBytes(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="split-by-text"
      toolName="Split PDF by Text"
      description="Start a new PDF file at every page containing a phrase or marker you choose."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {zipBytes && file ? (
        <ResultCard
          filename={file.name.replace(/\.pdf$/i, "") + "-split-by-text.zip"}
          filesize={zipBytes.byteLength}
          fileExtension=".zip"
          notes={`Created ${sections?.length || 0} PDF sections matching "${query}".`}
          onDownload={(n) => downloadBytes(zipBytes, n || "split-by-text.zip", "application/zip")}
          onReset={reset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF to split by text"
          subtitle="Great for combined invoices, statements, or reports"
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

          <div className="space-y-3 rounded-xl border border-border bg-surface-subtle/40 p-4">
            <label className="block text-xs font-semibold text-foreground">
              Split before every page containing:
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. INVOICE # or Chapter"
                className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
              />
              <button
                type="button"
                disabled={isSearching || !query.trim()}
                onClick={handleFind}
                className="primary-button text-xs shrink-0"
              >
                {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                <span>Find Split Points</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} />
                <span>Case sensitive</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} />
                <span>Regular expression (Regex)</span>
              </label>
            </div>
          </div>

          {sections && (
            <div className="space-y-4">
              <p className="text-xs font-semibold text-foreground">
                Detected {sections.length} section{sections.length === 1 ? "" : "s"}:
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {sections.map((s, i) => (
                  <div key={i} className="rounded-lg border border-border bg-surface px-3 py-2 text-xs flex items-center justify-between">
                    <span className="font-medium text-foreground">Part {i + 1}</span>
                    <span className="text-muted-foreground">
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
                <span>Export {sections.length} PDFs as ZIP</span>
              </button>
            </div>
          )}
        </div>
      )}
    </ToolPageLayout>
  );
}
