"use client";

import { useState } from "react";
import { AlertCircle, FileText, Images, Loader2 } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { pdfToTiff, TiffColorMode, TiffCompression } from "@/lib/pdf/to-tiff";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function PdfToTiffPage() {
  const [file, setFile] = useState<{ name: string; size: number; bytes: Uint8Array; pageCount: number } | null>(null);
  const [dpi, setDpi] = useState(150);
  const [colorMode, setColorMode] = useState<TiffColorMode>("rgb");
  const [compression, setCompression] = useState<TiffCompression>("packbits");
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tiffBytes, setTiffBytes] = useState<Uint8Array | null>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setTiffBytes(null);
    const f = files[0];
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const info = await getPdfInfo(bytes);
      setFile({ name: f.name, size: f.size, bytes, pageCount: info.pageCount });
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "Invalid PDF"}`);
    }
  };

  const handleConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const res = await pdfToTiff(file.bytes, {
        dpi,
        colorMode,
        compression,
        onProgress: (current, total) => setProgress({ current, total }),
      });
      setTiffBytes(res.bytes);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to encode multi-page TIFF.");
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const reset = () => {
    setFile(null);
    setTiffBytes(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="pdf-to-tiff"
      toolName="PDF to TIFF"
      description="Convert PDF pages into a multi-page TIFF with lossless PackBits compression, up to 600 DPI."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {tiffBytes && file ? (
        <ResultCard
          filename={file.name.replace(/\.pdf$/i, "") + ".tiff"}
          filesize={tiffBytes.byteLength}
          fileExtension=".tiff"
          downloadButtonLabel="Download Multi-Page TIFF"
          notes={`Packed ${file.pageCount} page(s) at ${dpi} DPI (${colorMode.toUpperCase()}) into a multi-page TIFF.`}
          onDownload={(n) => downloadBytes(tiffBytes, n || "document.tiff", "image/tiff")}
          onReset={reset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF to convert to TIFF"
          subtitle="Builds a single multi-IFD .tiff file locally"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)} · {file.pageCount} page(s)
                </p>
              </div>
            </div>
            <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-destructive">
              Change file
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-border bg-surface-subtle/40 p-4 text-xs">
            <div>
              <label className="block font-semibold text-foreground mb-2">Resolution (DPI)</label>
              <div className="flex gap-2">
                {[150, 200, 300, 600].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDpi(val)}
                    className={`rounded-lg border px-3 py-1.5 font-medium ${
                      dpi === val ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-foreground"
                    }`}
                  >
                    {val} DPI
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-2">Color Mode</label>
              <div className="flex gap-2">
                {([
                  { id: "rgb", label: "Color (RGB)" },
                  { id: "grayscale", label: "Grayscale" },
                  { id: "bw", label: "B&W (1-bit)" },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setColorMode(m.id)}
                    className={`rounded-lg border px-3 py-1.5 font-medium ${
                      colorMode === m.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-foreground"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="block text-sm font-medium">Compression
            <select disabled={isProcessing} value={compression} onChange={e => setCompression(e.target.value as TiffCompression)} className="ml-3 rounded-lg border border-border bg-surface p-2">
              <option value="packbits">PackBits (lossless)</option><option value="none">Uncompressed</option>
            </select>
          </label>
          <button type="button" disabled={isProcessing} onClick={handleConvert} className="primary-button w-full">
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Encoding TIFF{progress ? ` (page ${progress.current}/${progress.total})` : "…"}</span>
              </>
            ) : (
              <>
                <Images className="h-4 w-4" />
                <span>Convert to Multi-Page TIFF</span>
              </>
            )}
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
