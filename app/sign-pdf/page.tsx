"use client";

import { useState, useRef, useEffect } from "react";
import {
  PenLine,
  Type,
  Upload,
  Loader2,
  FileText,
  Download,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Move,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { signPdf } from "@/lib/pdf/sign-pdf";
import { getPdfInfo, renderPdfPageToCanvas } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function SignPdfPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);

  const [sigMode, setSigMode] = useState<"draw" | "type" | "upload">("draw");
  const [typedName, setTypedName] = useState("");
  const [typedFont, setTypedFont] = useState<"cursive" | "serif" | "sans">("cursive");
  const [sigBytes, setSigBytes] = useState<Uint8Array | null>(null);
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);
  const [sigType, setSigType] = useState<"png" | "jpg">("png");

  // Visual signature placement on page (percentages or points)
  const [selectedPage, setSelectedPage] = useState(1); // 1-based human page number
  const [sigPos, setSigPos] = useState<{ xPercent: number; yPercent: number; widthPercent: number }>({
    xPercent: 35,
    yPercent: 75,
    widthPercent: 30,
  });

  const [pageSizePt, setPageSizePt] = useState<{ width: number; height: number }>({ width: 595, height: 842 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);

  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [drawEmpty, setDrawEmpty] = useState(true);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);

  // File loading
  const handlePdf = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResultBytes(null);
    const f = files[0];
    try {
      const buffer = await f.arrayBuffer();
      const uint8 = new Uint8Array(buffer);
      const info = await getPdfInfo(uint8);
      setFile({ name: f.name, size: f.size, bytes: uint8, pageCount: info.pageCount });
      setSelectedPage(1);
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "File error"}`);
    }
  };

  // Render PDF page to canvas
  useEffect(() => {
    if (!file || !previewCanvasRef.current) return;
    let cancelled = false;

    async function render() {
      if (!file || !previewCanvasRef.current) return;
      try {
        const viewport = await renderPdfPageToCanvas(file.bytes, selectedPage, previewCanvasRef.current, 1.2);
        if (!cancelled && viewport) {
          setPageSizePt({ width: viewport.width / 1.2, height: viewport.height / 1.2 });
        }
      } catch (err: any) {
        if (!cancelled && err?.name !== "RenderingCancelledException") {
          console.error("Preview render failed:", err);
        }
      }
    }
    render();
    return () => {
      cancelled = true;
    };
  }, [file, selectedPage]);

  // Drawing signature handlers
  const handleDrawPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (e.type === "pointerdown") {
      isDrawingRef.current = true;
      setDrawEmpty(false);
      canvas.setPointerCapture(e.pointerId);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#111827";
    } else if (e.type === "pointermove" && isDrawingRef.current) {
      ctx.lineTo(x, y);
      ctx.stroke();
    } else if (e.type === "pointerup" || e.type === "pointercancel") {
      isDrawingRef.current = false;
      // Commit drawn signature
      commitDrawnSignature();
    }
  };

  const clearDrawing = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setDrawEmpty(true);
    setSigBytes(null);
    setSigDataUrl(null);
  };

  const commitDrawnSignature = async () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    setSigDataUrl(dataUrl);
    setSigType("png");
    const res = await fetch(dataUrl);
    const buf = await res.arrayBuffer();
    setSigBytes(new Uint8Array(buf));
  };

  // Type signature to canvas
  const commitTypedSignature = async () => {
    if (!typedName.trim()) return;
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 200;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 600, 200);
    ctx.fillStyle = "#111827";
    if (typedFont === "cursive") {
      ctx.font = "italic 54px 'Brush Script MT', 'Dancing Script', cursive";
    } else if (typedFont === "serif") {
      ctx.font = "italic 48px 'Georgia', serif";
    } else {
      ctx.font = "italic 44px 'Segoe UI', sans-serif";
    }
    ctx.textBaseline = "middle";
    ctx.fillText(typedName, 30, 100);
    const dataUrl = canvas.toDataURL("image/png");
    setSigDataUrl(dataUrl);
    setSigType("png");
    const res = await fetch(dataUrl);
    const buf = await res.arrayBuffer();
    setSigBytes(new Uint8Array(buf));
  };

  useEffect(() => {
    if (sigMode === "type" && typedName.trim()) {
      commitTypedSignature();
    }
  }, [typedName, typedFont, sigMode]);

  // Upload image handler
  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const isPng = f.type === "image/png" || f.name.toLowerCase().endsWith(".png");
    const isJpg = f.type === "image/jpeg" || f.name.toLowerCase().endsWith(".jpg") || f.name.toLowerCase().endsWith(".jpeg");
    if (!isPng && !isJpg) {
      setErrorMessage("Signature must be a PNG or JPG file.");
      return;
    }
    const buf = await f.arrayBuffer();
    const bytes = new Uint8Array(buf);
    setSigBytes(bytes);
    setSigType(isPng ? "png" : "jpg");
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: isPng ? "image/png" : "image/jpeg" });
    const url = URL.createObjectURL(blob);
    setSigDataUrl(url);
    setErrorMessage(null);
  };

  // Sign & Export
  const handleRun = async () => {
    if (!file || !sigBytes) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      // Calculate coordinates in PDF user-space points
      // PDF coordinate system has origin (0,0) at bottom-left!
      const targetPageWidth = pageSizePt.width;
      const targetPageHeight = pageSizePt.height;

      const sigWidthPt = (sigPos.widthPercent / 100) * targetPageWidth;
      const sigHeightPt = sigWidthPt * 0.4; // proportional height estimate
      const xPt = (sigPos.xPercent / 100) * targetPageWidth;
      // Convert top-down percentage to bottom-up PDF points:
      const yPt = targetPageHeight - ((sigPos.yPercent / 100) * targetPageHeight) - sigHeightPt;

      const out = await signPdf(file.bytes, sigBytes, sigType, {
        pageIndex: selectedPage - 1, // 0-based index for engine
        x: Math.max(0, xPt),
        y: Math.max(0, yPt),
        width: sigWidthPt,
        height: sigHeightPt,
      });
      setResultBytes(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to sign PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!resultBytes || !file) return;
    downloadBytes(
      resultBytes,
      file.name.replace(/\.pdf$/i, "") + "-signed.pdf",
      "application/pdf"
    );
  };

  const handleReset = () => {
    setFile(null);
    setSigBytes(null);
    setSigDataUrl(null);
    setResultBytes(null);
    setErrorMessage(null);
    setSelectedPage(1);
    setDrawEmpty(true);
  };

  return (
    <ToolPageLayout
      toolId="sign-pdf"
      toolName="Sign PDF"
      description="Draw, type, or upload your signature and place it visually anywhere on any page of your document."
    >
      {/* Global Error Notice (visible across all states) */}
      {errorMessage && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Action could not be completed</p>
            <p className="mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {resultBytes && file ? (
        <ResultCard
          filename={file.name.replace(/\.pdf$/i, "") + "-signed.pdf"}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          fileExtension=".pdf"
          notes={`Visual signature applied on Page ${selectedPage} of ${file.pageCount}.`}
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF here"
          subtitle="or browse to select and sign"
          onFilesSelected={handlePdf}
        />
      ) : (
        <div className="space-y-6">
          {/* Top file meta */}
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
              Change PDF
            </button>
          </div>

          {/* Legal / Visual Signature Notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle p-3.5 text-xs text-muted-foreground">
            <ShieldAlert className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" />
            <span>
              <strong>Visual signature:</strong> Burns signature artwork into the selected page. For legally binding cryptographic PKI certificates with tamper seals, use a digital signing authority.
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Signature Creation & Controls */}
            <div className="lg:col-span-5 space-y-5">
              {/* Signature Mode Tabs */}
              <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
                <div className="flex rounded-lg border border-border bg-surface-subtle p-1">
                  <button
                    type="button"
                    onClick={() => setSigMode("draw")}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                      sigMode === "draw"
                        ? "bg-surface text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    <span>Draw</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSigMode("type")}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                      sigMode === "type"
                        ? "bg-surface text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Type className="h-3.5 w-3.5" />
                    <span>Type</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSigMode("upload")}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                      sigMode === "upload"
                        ? "bg-surface text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload</span>
                  </button>
                </div>

                {/* Tab 1: Draw */}
                {sigMode === "draw" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Draw with finger, mouse, or stylus</span>
                      <button
                        type="button"
                        onClick={clearDrawing}
                        className="inline-flex items-center gap-1 text-destructive hover:underline text-xs"
                      >
                        <Trash2 className="h-3 w-3" /> Clear
                      </button>
                    </div>
                    <canvas
                      ref={drawCanvasRef}
                      width={400}
                      height={140}
                      onPointerDown={handleDrawPointer}
                      onPointerMove={handleDrawPointer}
                      onPointerUp={handleDrawPointer}
                      onPointerCancel={handleDrawPointer}
                      className="w-full h-36 rounded-xl border border-dashed border-border bg-white cursor-crosshair touch-none shadow-inner"
                    />
                  </div>
                )}

                {/* Tab 2: Type */}
                {sigMode === "type" && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Type your name or initials…"
                      value={typedName}
                      onChange={(e) => setTypedName(e.target.value)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                    <div className="flex gap-2">
                      {(["cursive", "serif", "sans"] as const).map((font) => (
                        <button
                          key={font}
                          type="button"
                          onClick={() => setTypedFont(font)}
                          className={`flex-1 rounded-lg border py-1.5 text-xs capitalize transition ${
                            typedFont === font
                              ? "border-primary bg-primary/10 text-primary font-semibold"
                              : "border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {font}
                        </button>
                      ))}
                    </div>
                    {typedName && (
                      <div className="rounded-xl border border-border bg-white p-3 text-center h-20 flex items-center justify-center">
                        <span
                          className={`text-2xl text-slate-900 ${
                            typedFont === "cursive"
                              ? "italic font-serif"
                              : typedFont === "serif"
                              ? "font-serif italic"
                              : "font-sans italic"
                          }`}
                        >
                          {typedName}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Tab 3: Upload */}
                {sigMode === "upload" && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-muted-foreground">
                      Upload an image of your signature (transparent PNG recommended)
                    </label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={handleUploadImage}
                      className="block w-full text-xs text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-border file:text-xs file:font-semibold file:bg-surface-subtle file:text-foreground hover:file:bg-surface-raised cursor-pointer"
                    />
                    {sigDataUrl && (
                      <div className="rounded-xl border border-border bg-white p-2 flex items-center justify-center h-24">
                        <img src={sigDataUrl} alt="Signature preview" className="max-h-full max-w-full object-contain" />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Placement & Page Controls */}
              <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Signature Placement &amp; Sizing
                </h4>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-muted-foreground mb-1">Target Page</label>
                    <select
                      value={selectedPage}
                      onChange={(e) => setSelectedPage(Number(e.target.value))}
                      className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {Array.from({ length: file.pageCount }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          Page {i + 1} of {file.pageCount}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-muted-foreground mb-1">Signature Width ({sigPos.widthPercent}%)</label>
                    <input
                      type="range"
                      min={10}
                      max={70}
                      value={sigPos.widthPercent}
                      onChange={(e) =>
                        setSigPos((p) => ({ ...p, widthPercent: Number(e.target.value) }))
                      }
                      className="w-full mt-2 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-muted-foreground mb-1">Horizontal Position ({sigPos.xPercent}%)</label>
                    <input
                      type="range"
                      min={0}
                      max={100 - sigPos.widthPercent}
                      value={sigPos.xPercent}
                      onChange={(e) =>
                        setSigPos((p) => ({ ...p, xPercent: Number(e.target.value) }))
                      }
                      className="w-full mt-2 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-muted-foreground mb-1">Vertical Position ({sigPos.yPercent}%)</label>
                    <input
                      type="range"
                      min={0}
                      max={85}
                      value={sigPos.yPercent}
                      onChange={(e) =>
                        setSigPos((p) => ({ ...p, yPercent: Number(e.target.value) }))
                      }
                      className="w-full mt-2 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={handleRun}
                disabled={!sigBytes || isProcessing}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-action-primary px-6 py-3 text-sm font-semibold text-action-primary-text shadow-sm transition hover:opacity-90 disabled:opacity-50 w-full"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Applying Signature…</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Sign &amp; Download PDF</span>
                  </>
                )}
              </button>
            </div>

            {/* Right Column: Visual Interactive Page Preview */}
            <div className="lg:col-span-7 rounded-xl border border-border bg-surface-subtle p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-foreground">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Move className="h-3.5 w-3.5 text-primary" /> Visual Document Canvas
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={selectedPage <= 1}
                    onClick={() => setSelectedPage((p) => Math.max(1, p - 1))}
                    className="p-1 rounded border border-border bg-surface hover:bg-surface-raised disabled:opacity-40"
                    title="Previous page"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span>
                    Page {selectedPage} of {file.pageCount}
                  </span>
                  <button
                    type="button"
                    disabled={selectedPage >= file.pageCount}
                    onClick={() => setSelectedPage((p) => Math.min(file.pageCount, p + 1))}
                    className="p-1 rounded border border-border bg-surface hover:bg-surface-raised disabled:opacity-40"
                    title="Next page"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Canvas viewport with visual overlay */}
              <div
                ref={previewContainerRef}
                className="relative flex justify-center overflow-auto max-h-[620px] rounded-lg border border-border bg-white shadow-sm p-2"
              >
                <div className="relative inline-block">
                  <canvas ref={previewCanvasRef} className="max-w-full h-auto object-contain block" />

                  {/* Visual Signature Overlay */}
                  {sigDataUrl && (
                    <div
                      style={{
                        position: "absolute",
                        left: `${sigPos.xPercent}%`,
                        top: `${sigPos.yPercent}%`,
                        width: `${sigPos.widthPercent}%`,
                      }}
                      className="border-2 border-primary/80 bg-primary/10 rounded cursor-move select-none p-1 transition-all shadow-sm"
                    >
                      <img
                        src={sigDataUrl}
                        alt="Signature placement"
                        className="w-full h-auto pointer-events-none block"
                      />
                      <span className="absolute -top-5 left-0 text-[10px] bg-primary text-primary-foreground font-semibold px-1 rounded">
                        Signature Box
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground text-center">
                Use the position and size sliders on the left to align your signature exactly where desired.
              </p>
            </div>
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
