"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, FileText, Loader2, PenTool } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { getPdfJs } from "@/lib/pdf/pdf-loader";
import {
  canvasesToPdf,
  HandwritingFontStyle,
  PaperStyle,
  renderTextToHandwritingCanvases,
} from "@/lib/pdf/handwriting";
import { downloadBytes } from "@/lib/files/download";

export default function PdfToHandwritingPage() {
  const [tab, setTab] = useState<"pdf" | "text">("pdf");
  const [text, setText] = useState("");
  const [sourceName, setSourceName] = useState("handwritten-notes");
  const [paper, setPaper] = useState<PaperStyle>("ruled");
  const [fontStyle, setFontStyle] = useState<HandwritingFontStyle>("neat-cursive");
  const [inkColor, setInkColor] = useState("#1d3b8b");
  const [fontSize, setFontSize] = useState(24);
  const [jitter, setJitter] = useState(1.2);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResultBytes(null);
    setIsProcessing(true);
    const f = files[0];
    setSourceName(f.name.replace(/\.pdf$/i, ""));
    try {
      const pdfjs = await getPdfJs();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
      const pages: string[] = [];
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p);
        const tc = await page.getTextContent();
        const pageStr = (tc.items as any[]).map((i) => i.str || "").join(" ").trim();
        if (pageStr) pages.push(pageStr);
      }
      await doc.destroy();
      const combined = pages.join("\n\n");
      if (!combined.trim()) {
        setErrorMessage("No selectable text found in this PDF. Try OCR PDF first or switch to Type or paste.");
      } else {
        setText(combined);
      }
    } catch (err: any) {
      setErrorMessage(`Failed to extract PDF text: ${err?.message || "Invalid PDF"}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConvert = async () => {
    if (!text.trim()) {
      setErrorMessage("Please upload a PDF with text or type/paste text first.");
      return;
    }
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const canvases = renderTextToHandwritingCanvases(text, {
        paper,
        fontStyle,
        inkColor,
        fontSize,
        jitter,
      });
      const out = await canvasesToPdf(canvases);
      setResultBytes(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to generate handwriting PDF.");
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
      toolId="pdf-to-handwriting"
      toolName="Turn any PDF into your handwriting"
      description="Convert a PDF or typed text onto realistic ruled, grid, or blank notebook paper. Nothing is ever uploaded."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="What to convert" className="inline-flex rounded-xl border border-border bg-surface-subtle p-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "pdf"}
            onClick={() => setTab("pdf")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === "pdf" ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground"
            }`}
          >
            PDF file
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "text"}
            onClick={() => setTab("text")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === "text" ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground"
            }`}
          >
            Type or paste
          </button>
        </div>

        <Link href="/text-to-handwriting" className="text-xs font-medium text-primary hover:underline">
          Only have typed text? Open Text to Handwriting →
        </Link>
      </div>

      {resultBytes ? (
        <ResultCard
          filename={`${sourceName}-handwritten.pdf`}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          notes="Rendered onto handwritten notebook pages in browser."
          onDownload={(n) => downloadBytes(resultBytes, n || `${sourceName}-handwritten.pdf`)}
          onReset={reset}
        />
      ) : (
        <div className="space-y-5">
          {tab === "pdf" && !text && (
            <DropZone
              accept=".pdf"
              multiple={false}
              title="Choose a PDF"
              subtitle="Notes, assignments, or study guides — stays on your device"
              onFilesSelected={handleFile}
            />
          )}

          {(tab === "text" || text) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-foreground">
                  <FileText className="h-3.5 w-3.5 text-primary" />
                  <span>Text to Render ({text.length} chars)</span>
                </span>
                <button type="button" onClick={reset} className="text-muted-foreground hover:text-destructive">
                  Clear
                </button>
              </div>
              <textarea aria-label="Extracted text"
                rows={7}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste or edit text to convert to handwriting…"
                className="w-full rounded-xl border border-border bg-surface p-3.5 text-sm text-foreground"
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-4 rounded-xl border border-border bg-surface-subtle/40 p-4 text-xs">
            <div>
              <label htmlFor="paper" className="block font-semibold text-foreground mb-1">Paper Type</label>
              <select id="paper"
                value={paper}
                onChange={(e) => setPaper(e.target.value as PaperStyle)}
                className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5"
              >
                <option value="ruled">Ruled Notebook</option>
                <option value="grid">Graph Grid</option>
                <option value="blank">Plain White</option>
                <option value="vintage">Vintage Cream</option>
              </select>
            </div>
            <div>
              <label htmlFor="fontStyle" className="block font-semibold text-foreground mb-1">Handwriting Style</label>
              <select id="fontStyle"
                value={fontStyle}
                onChange={(e) => setFontStyle(e.target.value as HandwritingFontStyle)}
                className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5"
              >
                <option value="neat-cursive">Neat Cursive</option>
                <option value="casual-print">Casual Print</option>
                <option value="classic-script">Classic Script</option>
              </select>
            </div>
            <div>
              <label htmlFor="inkColor" className="block font-semibold text-foreground mb-1">Ink Color</label>
              <select id="inkColor"
                value={inkColor}
                onChange={(e) => setInkColor(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5"
              >
                <option value="#1d3b8b">Ballpoint Blue</option>
                <option value="#1c1915">Dark Black</option>
                <option value="#9b2226">Red Pen</option>
              </select>
            </div>
            <div>
              <label htmlFor="fontSize" className="block font-semibold text-foreground mb-1">Font Size ({fontSize}px)</label>
              <input id="fontSize"
                type="range"
                min={18}
                max={34}
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                className="w-full"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={isProcessing || !text.trim()}
            onClick={handleConvert}
            className="primary-button w-full"
          >
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <PenTool className="h-4 w-4" />}
            <span>Generate Handwritten PDF</span>
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
