"use client";

import { useState } from "react";
import Tesseract from "tesseract.js";
import { AlertCircle, Download, Loader2, ScanLine } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { getPdfJs } from "@/lib/pdf/pdf-loader";
import { txtToPdf } from "@/lib/pdf/txt-to-pdf";
import { downloadBytes } from "@/lib/files/download";

export default function HandwritingToPdfPage() {
  const [recognizedText, setRecognizedText] = useState("");
  const [sourceName, setSourceName] = useState("typed-notes");
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);

  const preprocessCanvas = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const gray = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      // Enhance contrast while preserving soft anti-aliased strokes
      const boosted = gray < 155 ? Math.max(0, gray - 40) : Math.min(255, gray + 40);
      d[i] = d[i + 1] = d[i + 2] = boosted;
    }
    ctx.putImageData(img, 0, 0);
  };

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setPdfBytes(null);
    setIsRecognizing(true);
    setStatusMsg("Starting on-device OCR engine…");
    setSourceName(files[0].name.replace(/\.[^.]+$/, ""));

    const canvas = document.createElement("canvas");
    let worker: Awaited<ReturnType<typeof Tesseract.createWorker>> | undefined;
    try {
      worker = await Tesseract.createWorker("eng");
      const pageTexts: string[] = [];

      for (const f of files) {
        if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") {
          const pdfjs = await getPdfJs();
          const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
          try {
          for (let p = 1; p <= doc.numPages; p++) {
            setStatusMsg(`Recognizing handwritten PDF page ${p} of ${doc.numPages}…`);
            const page = await doc.getPage(p);
            const vp = page.getViewport({ scale: 2.0 });
            if (vp.width * vp.height > 16_000_000 || Math.max(vp.width, vp.height) > 16384) throw new Error("Page is too large. Resize the scan first.");
            canvas.width = Math.floor(vp.width);
            canvas.height = Math.floor(vp.height);
            const ctx = canvas.getContext("2d")!;
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx as any, viewport: vp }).promise;
            preprocessCanvas(canvas);
            const { data } = await worker.recognize(canvas);
            pageTexts.push(data.text.trim());
          }
          } finally { await doc.destroy(); }
        } else {
          setStatusMsg(`Recognizing "${f.name}"…`);
          const url = URL.createObjectURL(f);
          try {
            const img = new Image();
            await new Promise<void>((res, rej) => {
              img.onload = () => res();
              img.onerror = () => rej(new Error("Could not load image"));
              img.src = url;
            });
            if (img.naturalWidth * img.naturalHeight > 16_000_000 || Math.max(img.naturalWidth, img.naturalHeight) > 16384) throw new Error("Photo is too large. Resize it first.");
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext("2d")!;
            ctx.drawImage(img, 0, 0);
            preprocessCanvas(canvas);
            const { data } = await worker.recognize(canvas);
            pageTexts.push(data.text.trim());
          } finally {
            URL.revokeObjectURL(url);
          }
        }
      }

      const combined = pageTexts.filter(Boolean).join("\n\n");
      if (!combined) throw new Error("No readable handwriting detected. Try a brighter, higher-contrast photo.");
      setRecognizedText(combined);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to recognize handwritten pages.");
    } finally {
      canvas.width = canvas.height = 0;
      await worker?.terminate();
      setIsRecognizing(false);
      setStatusMsg("");
    }
  };

  const handleExport = async () => {
    if (!recognizedText.trim()) return;
    setIsExporting(true);
    setErrorMessage(null);
    try {
      const out = await txtToPdf(recognizedText, { fontFamily: "sans", fontSize: 11 });
      setPdfBytes(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to generate typed PDF.");
    } finally {
      setIsExporting(false);
    }
  };

  const reset = () => {
    setRecognizedText("");
    setPdfBytes(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="handwriting-to-pdf"
      toolName="Handwriting to PDF"
      description="Convert handwritten pages or photos into clean, selectable typed text PDFs directly on your device."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {pdfBytes ? (
        <ResultCard
          filename={`${sourceName}-typed.pdf`}
          filesize={pdfBytes.byteLength}
          pdfBytes={pdfBytes}
          notes="Converted handwritten input into selectable typed text PDF."
          onDownload={(n) => downloadBytes(pdfBytes, n || `${sourceName}-typed.pdf`)}
          onReset={reset}
        />
      ) : isRecognizing ? (
        <div className="flex flex-col items-center justify-center py-14 text-sm text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary mb-3" />
          <span>{statusMsg || "Running on-device handwriting OCR…"}</span>
        </div>
      ) : !recognizedText ? (
        <DropZone
          accept=".pdf,.png,.jpg,.jpeg,.webp,image/*,application/pdf"
          multiple
          title="Drop photos or PDFs of handwritten pages"
          subtitle="Runs contrast cleanup and Tesseract OCR locally"
          onFilesSelected={handleFiles}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <ScanLine className="h-4 w-4 text-primary" />
              <span>Review &amp; Edit Recognized Text Before Exporting</span>
            </p>
            <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-destructive">
              Start over
            </button>
          </div>
          <textarea
            rows={12}
            value={recognizedText}
            onChange={(e) => setRecognizedText(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface p-3.5 text-sm text-foreground"
          />
          <button type="button" disabled={isExporting} onClick={handleExport} className="primary-button w-full">
            {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            <span>Export Typed Text PDF</span>
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
