"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Download, Fingerprint, RefreshCw } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { downloadBytes } from "@/lib/files/download";

export default function ThumbmarkGeneratorPage() {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState("thumbmark");
  const [threshold, setThreshold] = useState(145);
  const [contrast, setContrast] = useState(1.4);
  const [inkColor, setInkColor] = useState("#1a3a8a");
  const [invertImage, setInvertImage] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    const f = files[0];
    setFileName(f.name.replace(/\.[^.]+$/, ""));
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setImgEl(img);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setErrorMessage("Could not load this image. Use a JPG or PNG photo.");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const maxDim = 900;
    const scale = Math.min(1, maxDim / Math.max(imgEl.naturalWidth, imgEl.naturalHeight));
    const w = Math.max(1, Math.round(imgEl.naturalWidth * scale));
    const h = Math.max(1, Math.round(imgEl.naturalHeight * scale));

    const c = canvasRef.current;
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(imgEl, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    const hex = inkColor.replace("#", "");
    const ir = parseInt(hex.slice(0, 2), 16) || 26;
    const ig = parseInt(hex.slice(2, 4), 16) || 58;
    const ib = parseInt(hex.slice(4, 6), 16) || 138;

    for (let i = 0; i < d.length; i += 4) {
      let lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      if (invertImage) lum = 255 - lum;
      // Contrast boost around midpoint 128
      const adj = Math.max(0, Math.min(255, (lum - 128) * contrast + 128));
      if (adj < threshold) {
        const strength = Math.min(255, Math.round(((threshold - adj) / Math.max(1, threshold)) * 255 * 1.4));
        d[i] = ir;
        d[i + 1] = ig;
        d[i + 2] = ib;
        d[i + 3] = Math.max(110, strength);
      } else {
        // Paper becomes fully transparent
        d[i + 3] = 0;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }, [imgEl, threshold, contrast, inkColor, invertImage]);

  const handleDownloadPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    c.toBlob((blob) => {
      if (!blob) return;
      blob.arrayBuffer().then((buf) => downloadBytes(new Uint8Array(buf), `${fileName}-transparent.png`, "image/png"));
    }, "image/png");
  };

  return (
    <ToolPageLayout
      toolId="thumbmark-generator"
      toolName="Make a clean thumbmark from your own print"
      description="Photograph your inked thumbprint on white paper. Ridges are lifted onto a clean transparent PNG ready for forms — nothing is uploaded."
    >
      <div className="mb-5 flex flex-wrap justify-center gap-2">
        {["Transparent PNG", "No upload", "No watermark", "No sign-up", "Free"].map((pill) => (
          <span key={pill} className="rounded-full border border-border bg-surface-subtle px-3 py-1 text-[11px] font-medium text-foreground">
            {pill}
          </span>
        ))}
      </div>

      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {!imgEl ? (
        <div className="space-y-4">
          <DropZone
            accept=".png,.jpg,.jpeg,.webp,image/*"
            multiple={false}
            title="1. Take or choose a photo of your thumbprint"
            subtitle="Ink pad or stamp pad on white paper in good light — never leaves your device"
            onFilesSelected={handleFiles}
          />
          <p className="text-center text-[11.5px] text-muted-foreground">
            This tool lifts ridges from a real photograph of your own thumbprint; it does not generate synthetic biometric prints.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 space-y-4 rounded-xl border border-border bg-surface-subtle/40 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Fingerprint className="h-4 w-4 text-primary" />
                <span>Ridge Extraction Settings</span>
              </span>
              <button
                type="button"
                onClick={() => setImgEl(null)}
                className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="h-3 w-3" /> New photo
              </button>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1">
                Ridge Threshold ({threshold})
              </label>
              <input
                type="range"
                min={60}
                max={220}
                value={threshold}
                onChange={(e) => setThreshold(parseInt(e.target.value, 10))}
                className="w-full"
              />
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1">
                Contrast ({contrast.toFixed(1)}×)
              </label>
              <input
                type="range"
                min={0.8}
                max={2.6}
                step={0.1}
                value={contrast}
                onChange={(e) => setContrast(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1">Ink Color</label>
              <div className="flex gap-2">
                {[
                  { label: "Stamp Blue", hex: "#1a3a8a" },
                  { label: "Ink Black", hex: "#111827" },
                  { label: "Violet Pad", hex: "#4c1d95" },
                ].map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setInkColor(c.hex)}
                    className={`rounded-lg border px-2.5 py-1.5 font-medium ${
                      inkColor === c.hex
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface text-foreground"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={invertImage}
                onChange={(e) => setInvertImage(e.target.checked)}
              />
              <span>Invert light/dark (for white ridges on dark background)</span>
            </label>

            <button type="button" onClick={handleDownloadPng} className="primary-button w-full">
              <Download className="h-4 w-4" />
              <span>Download Transparent PNG</span>
            </button>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-border p-4 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px] bg-card">
            <p className="text-[11px] font-medium text-muted-foreground mb-2">
              Transparent Background Preview (checkerboard = transparent)
            </p>
            <canvas ref={canvasRef} className="mx-auto max-h-[440px] w-auto object-contain" />
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
