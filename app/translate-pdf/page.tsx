"use client";

import { useState } from "react";
import {
  Languages,
  Loader2,
  FileText,
  Download,
  RefreshCw,
  Copy,
  AlertCircle,
  CheckCircle2,
  Key,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { getPdfInfo, getPdfJs } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";
import { txtToPdf } from "@/lib/pdf/txt-to-pdf";
import { translateText } from "@/lib/ai/translate";

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "es", name: "Spanish (Español)" },
  { code: "fr", name: "French (Français)" },
  { code: "de", name: "German (Deutsch)" },
  { code: "it", name: "Italian (Italiano)" },
  { code: "pt", name: "Portuguese (Português)" },
  { code: "hi", name: "Hindi (हिन्दी)" },
  { code: "zh", name: "Chinese (中文)" },
  { code: "ja", name: "Japanese (日本語)" },
  { code: "ar", name: "Arabic (العربية)" },
  { code: "ru", name: "Russian (Русский)" },
  { code: "nl", name: "Dutch (Nederlands)" },
];

export default function TranslatePdfPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);

  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("es");
  const [apiKey, setApiKey] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMsg, setProgressMsg] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Per-page extracted source and translated text
  const [pageResults, setPageResults] = useState<
    Array<{ pageNum: number; sourceText: string; translatedText: string }>
  >([]);
  const [activePageIndex, setActivePageIndex] = useState(0);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setPageResults([]);
    const f = files[0];
    try {
      const buffer = await f.arrayBuffer();
      const uint8 = new Uint8Array(buffer);
      const info = await getPdfInfo(uint8);
      setFile({ name: f.name, size: f.size, bytes: uint8, pageCount: info.pageCount });
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "File error"}`);
    }
  };

  const handleRun = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);
    setProgressMsg("Extracting text from PDF…");

    try {
      const pdfjs = await getPdfJs();
      const task = pdfjs.getDocument({ data: file.bytes.slice() });
      const doc = await task.promise;
      try {
      const totalPages = doc.numPages;

      const results: Array<{ pageNum: number; sourceText: string; translatedText: string }> = [];
      const tgtObj = LANGUAGES.find((l) => l.code === targetLang);
      const tgtName = tgtObj?.name || targetLang;

      for (let p = 1; p <= totalPages; p++) {
        setProgressMsg(`Translating page ${p} of ${totalPages}…`);
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        const items = content.items as any[];
        const text = items.map((i) => i.str).join(" ").trim();

        if (!text) {
          results.push({ pageNum: p, sourceText: "(No text layer found on this page)", translatedText: "(No text found to translate)" });
          continue;
        }

        const translated = await translateText(text, sourceLang, targetLang, apiKey);

        results.push({ pageNum: p, sourceText: text, translatedText: translated });
      }

      setPageResults(results);
      setActivePageIndex(0);
      } finally { await doc.destroy(); }
    } catch (err: any) {
      setErrorMessage(err?.message || "Translation failed. Check network connection or API key.");
    } finally {
      setIsProcessing(false);
      setProgressMsg("");
    }
  };

  const handleCopyCurrent = async () => {
    const cur = pageResults[activePageIndex];
    if (cur?.translatedText) {
      await navigator.clipboard.writeText(cur.translatedText);
    }
  };

  const handleCopyAll = async () => {
    const full = pageResults
      .map((p) => `--- Page ${p.pageNum} ---\n${p.translatedText}`)
      .join("\n\n");
    if (full) {
      await navigator.clipboard.writeText(full);
    }
  };

  const handleDownloadTxt = () => {
    const full = pageResults
      .map((p) => `--- Page ${p.pageNum} ---\n${p.translatedText}`)
      .join("\n\n");
    const bytes = new TextEncoder().encode(full);
    downloadBytes(
      bytes,
      file ? `${file.name.replace(/\.pdf$/i, "")}-translated-${targetLang}.txt` : "translated.txt",
      "text/plain"
    );
  };

  const handleDownloadPdf = async () => {
    if (!file || pageResults.length === 0) return;
    try {
      const out = await txtToPdf(pageResults.map(res => `Translated Page ${res.pageNum} (${targetLang.toUpperCase()})\n\n${res.translatedText}`).join("\n\n"));
      downloadBytes(out, `${file.name.replace(/\.pdf$/i, "")}-translated-${targetLang}.pdf`, "application/pdf");
    } catch (err: any) {
      setErrorMessage(`PDF export error: ${err?.message || "Could not generate PDF"}`);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPageResults([]);
    setErrorMessage(null);
    setProgressMsg("");
  };

  return (
    <ToolPageLayout
      toolId="translate-pdf"
      toolName="Translate PDF"
      description="Extract and translate document text across languages with side-by-side inspection."
    >
      {/* Global Error Notice (visible in any state) */}
      {errorMessage && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Action could not be completed</p>
            <p className="mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {pageResults.length > 0 && file ? (
        <div className="space-y-6">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <Languages className="h-6 w-6 text-primary" />
              <div>
                <p className="font-semibold text-foreground text-sm">
                  Translation Complete ({pageResults.length} page{pageResults.length === 1 ? "" : "s"})
                </p>
                <p className="text-xs text-muted-foreground">
                  Target Language: {LANGUAGES.find((l) => l.code === targetLang)?.name || targetLang}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-raised transition"
              >
                <Copy className="h-3.5 w-3.5" /> Copy All Pages
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-raised transition"
              >
                <Download className="h-3.5 w-3.5" /> Download .txt
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-lg bg-action-primary px-3 py-1.5 text-xs font-semibold text-action-primary-text hover:opacity-90 transition"
              >
                <Download className="h-3.5 w-3.5" /> Export PDF
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition ml-2"
              >
                <RefreshCw className="h-3 w-3" /> Start Again
              </button>
            </div>
          </div>

          {/* Page Navigator */}
          {pageResults.length > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle px-4 py-2 text-xs">
              <span className="font-medium text-foreground">
                Showing Page {pageResults[activePageIndex].pageNum} of {pageResults.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={activePageIndex <= 0}
                  onClick={() => setActivePageIndex((p) => Math.max(0, p - 1))}
                  className="p-1 rounded border border-border bg-surface hover:bg-surface-raised disabled:opacity-40"
                  title="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={activePageIndex >= pageResults.length - 1}
                  onClick={() => setActivePageIndex((p) => Math.min(pageResults.length - 1, p + 1))}
                  className="p-1 rounded border border-border bg-surface hover:bg-surface-raised disabled:opacity-40"
                  title="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Side-by-Side Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Original Source Column */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
                <span>Original Source (Page {pageResults[activePageIndex].pageNum})</span>
              </div>
              <textarea
                readOnly
                value={pageResults[activePageIndex].sourceText}
                className="w-full h-96 rounded-xl border border-border bg-surface-subtle p-3.5 text-xs text-foreground font-mono focus:outline-none resize-none"
              />
            </div>

            {/* Translated Result Column */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
                <span>Translated Text ({LANGUAGES.find((l) => l.code === targetLang)?.name})</span>
                <button
                  type="button"
                  onClick={handleCopyCurrent}
                  className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-normal"
                >
                  <Copy className="h-3 w-3" /> Copy this page
                </button>
              </div>
              <textarea
                readOnly
                value={pageResults[activePageIndex].translatedText}
                className="w-full h-96 rounded-xl border border-border bg-surface p-3.5 text-xs text-foreground font-mono focus:outline-none resize-none shadow-inner"
              />
            </div>
          </div>
        </div>
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF here"
          subtitle="or browse to extract and translate"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-6">
          {/* Header file info */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-primary" />
              <div>
                <p className="font-semibold text-foreground text-sm">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)} · {file.pageCount} page{file.pageCount === 1 ? "" : "s"}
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

          {/* Translation Options Configuration */}
          <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Translation Settings
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Source Language
                </label>
                <select
                  value={sourceLang}
                  onChange={(e) => setSourceLang(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="auto">Auto-detect (Gemini key required)</option>
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Target Language
                </label>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Optional AI Gemini Key */}
            <div className="pt-2 border-t border-border">
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Optional: Google Gemini API Key (for large documents or complex layouts)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  placeholder="AIzaSy... (leave blank for built-in translation)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground font-mono focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Document text is sent to MyMemory for free translation, or Google Gemini when you supply a key. Select the source language for MyMemory.
              </p>
            </div>
          </div>

          {/* Action Trigger */}
          {isProcessing ? (
            <div className="flex items-center gap-3 py-4 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span>{progressMsg || "Translating…"}</span>
            </div>
          ) : (
            <button
              onClick={handleRun}
              className="inline-flex items-center gap-2 rounded-xl bg-action-primary px-6 py-2.5 text-sm font-semibold text-action-primary-text shadow-sm transition hover:opacity-90"
            >
              <Languages className="h-4 w-4" />
              <span>Translate PDF Documents</span>
            </button>
          )}
        </div>
      )}
    </ToolPageLayout>
  );
}
