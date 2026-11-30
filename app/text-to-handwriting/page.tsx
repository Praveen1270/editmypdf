"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Loader2, PenLine } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import {
  canvasesToPdf,
  HandwritingFontStyle,
  PaperStyle,
  renderTextToHandwritingCanvases,
} from "@/lib/pdf/handwriting";
import { downloadBytes } from "@/lib/files/download";

export default function TextToHandwritingPage() {
  const [text, setText] = useState(
    "Dear Reviewer,\n\nEvery word here is rendered directly inside your browser onto realistic notebook paper — with subtle natural ink variation and zero server uploads."
  );
  const [paper, setPaper] = useState<PaperStyle>("ruled");
  const [fontStyle, setFontStyle] = useState<HandwritingFontStyle>("neat-cursive");
  const [inkColor, setInkColor] = useState("#1d3b8b");
  const [fontSize, setFontSize] = useState(25);
  const [jitter, setJitter] = useState(1.2);
  const [isExporting, setIsExporting] = useState(false);
  const [pageCount, setPageCount] = useState(1);
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvases = renderTextToHandwritingCanvases(text || " ", {
      paper,
      fontStyle,
      inkColor,
      fontSize,
      jitter,
    });
    setPageCount(canvases.length);
    const target = previewRef.current;
    if (target && canvases[0]) {
      target.width = canvases[0].width;
      target.height = canvases[0].height;
      target.getContext("2d")?.drawImage(canvases[0], 0, 0);
    }
  }, [text, paper, fontStyle, inkColor, fontSize, jitter]);

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      const canvases = renderTextToHandwritingCanvases(text || " ", {
        paper,
        fontStyle,
        inkColor,
        fontSize,
        jitter,
      });
      const pdfBytes = await canvasesToPdf(canvases);
      downloadBytes(pdfBytes, "handwritten-notes.pdf", "application/pdf");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadPng = () => {
    const c = previewRef.current;
    if (!c) return;
    c.toBlob((blob) => {
      if (!blob) return;
      blob.arrayBuffer().then((buf) => downloadBytes(new Uint8Array(buf), "handwriting-page-1.png", "image/png"));
    }, "image/png");
  };

  return (
    <ToolPageLayout
      toolId="text-to-handwriting"
      toolName="Text to Handwriting"
      description="Type or paste text and get realistic handwritten notes on notebook paper — 100% private."
    >
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-6 space-y-4">
          <textarea aria-label="Text to convert"
            rows={10}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type or paste your text here…"
            className="w-full rounded-xl border border-border bg-surface p-3.5 text-sm text-foreground"
          />

          <div className="grid grid-cols-2 gap-3 text-xs rounded-xl border border-border bg-surface-subtle/40 p-4">
            <div>
              <label htmlFor="paper" className="block font-semibold text-foreground mb-1">Paper</label>
              <select id="paper" value={paper} onChange={(e) => setPaper(e.target.value as PaperStyle)} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5">
                <option value="ruled">Ruled Notebook</option>
                <option value="grid">Graph Grid</option>
                <option value="blank">Plain White</option>
                <option value="vintage">Vintage Cream</option>
              </select>
            </div>
            <div>
              <label htmlFor="fontStyle" className="block font-semibold text-foreground mb-1">Style</label>
              <select id="fontStyle" value={fontStyle} onChange={(e) => setFontStyle(e.target.value as HandwritingFontStyle)} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5">
                <option value="neat-cursive">Neat Cursive</option>
                <option value="casual-print">Casual Print</option>
                <option value="classic-script">Classic Script</option>
              </select>
            </div>
            <div>
              <label htmlFor="inkColor" className="block font-semibold text-foreground mb-1">Ink Color</label>
              <select id="inkColor" value={inkColor} onChange={(e) => setInkColor(e.target.value)} className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5">
                <option value="#1d3b8b">Ballpoint Blue</option>
                <option value="#1c1915">Dark Black</option>
                <option value="#9b2226">Red Pen</option>
              </select>
            </div>
            <div>
              <label htmlFor="jitter" className="block font-semibold text-foreground mb-1">Natural Jitter ({jitter})</label>
              <input id="jitter" type="range" min={0} max={2.5} step={0.2} value={jitter} onChange={(e) => setJitter(parseFloat(e.target.value))} className="w-full" />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button type="button" disabled={isExporting} onClick={handleDownloadPdf} className="primary-button flex-1">
              {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <PenLine className="h-4 w-4" />}
              <span>Download PDF ({pageCount} page{pageCount === 1 ? "" : "s"})</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-surface-subtle"
            >
              <Download className="h-4 w-4" />
              <span>Page 1 PNG</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-border bg-surface-subtle/50 p-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Live Page 1 Preview</span>
            <span>{pageCount} page(s) total</span>
          </div>
          <canvas ref={previewRef} className="w-full h-auto rounded-lg border border-border shadow-sm bg-white" />
        </div>
      </div>
    </ToolPageLayout>
  );
}
