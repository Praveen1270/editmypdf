"use client";

import { useState } from "react";
import { AlertCircle, FileText, Loader2 } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { txtToPdf } from "@/lib/pdf/txt-to-pdf";
import { downloadBytes } from "@/lib/files/download";

export default function TxtToPdfPage() {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("document");
  const [pageSize, setPageSize] = useState<"a4" | "letter">("a4");
  const [fontFamily, setFontFamily] = useState<"sans" | "serif" | "mono">("sans");
  const [fontSize, setFontSize] = useState(11);
  const [showLineNumbers, setShowLineNumbers] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResultBytes(null);
    const f = files[0];
    setFileName(f.name.replace(/\.[^.]+$/, ""));
    try {
      setText(await f.text());
    } catch (err: any) {
      setErrorMessage(`Could not read text file: ${err?.message || "Read error"}`);
    }
  };

  const handleConvert = async () => {
    if (!text.trim()) {
      setErrorMessage("Upload a .txt file or paste text first.");
      return;
    }
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const out = await txtToPdf(text, { pageSize, fontFamily, fontSize, showLineNumbers });
      setResultBytes(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to convert text to PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setText("");
    setResultBytes(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="txt-to-pdf"
      toolName="TXT to PDF"
      description="Convert plain-text files (.txt, .log, .csv) to clean PDFs with selectable Unicode text."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {resultBytes ? (
        <ResultCard
          filename={`${fileName}.pdf`}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          notes={`Converted ${text.length} characters to selectable PDF.`}
          onDownload={(n) => downloadBytes(resultBytes, n || `${fileName}.pdf`)}
          onReset={reset}
        />
      ) : (
        <div className="space-y-5">
          {!text && (
            <DropZone
              accept=".txt,.log,.md,.csv,text/plain"
              multiple={false}
              title="Drop a .txt file here"
              subtitle="Or type / paste plain text directly below"
              onFilesSelected={handleFiles}
            />
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">Plain Text Input</span>
              {text && (
                <button type="button" onClick={reset} className="text-muted-foreground hover:text-destructive">
                  Clear
                </button>
              )}
            </div>
            <textarea aria-label="Plain Text Input"
              rows={9}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste plain text here or drop a .txt file above…"
              className="w-full rounded-xl border border-border bg-surface p-3.5 font-mono text-xs text-foreground"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-4 rounded-xl border border-border bg-surface-subtle/40 p-4 text-xs">
            <div>
              <label htmlFor="pageSize" className="block font-semibold text-foreground mb-1">Paper Size</label>
              <select id="pageSize" value={pageSize} onChange={(e) => setPageSize(e.target.value as "a4" | "letter")} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5">
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
              </select>
            </div>
            <div>
              <label htmlFor="fontFamily" className="block font-semibold text-foreground mb-1">Font</label>
              <select id="fontFamily" value={fontFamily} onChange={(e) => setFontFamily(e.target.value as "sans" | "serif" | "mono")} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5">
                <option value="sans">Sans-serif (Arimo)</option>
                <option value="serif">Serif (Tinos)</option>
                <option value="mono">Monospace (Cousine)</option>
              </select>
            </div>
            <div>
              <label htmlFor="fontSize" className="block font-semibold text-foreground mb-1">Font Size (pt)</label>
              <input id="fontSize" type="number" min={7} max={24} value={fontSize} onChange={(e) => setFontSize(parseInt(e.target.value, 10) || 11)} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5" />
            </div>
            <label className="flex items-center gap-2 self-end pb-1.5 cursor-pointer">
              <input type="checkbox" checked={showLineNumbers} onChange={(e) => setShowLineNumbers(e.target.checked)} />
              <span>Show line numbers</span>
            </label>
          </div>

          <button type="button" disabled={isProcessing || !text.trim()} onClick={handleConvert} className="primary-button w-full">
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            <span>Convert TXT to PDF</span>
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
