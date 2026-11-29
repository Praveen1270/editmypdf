"use client";

import { useState } from "react";
import { AlertCircle, Download, FileArchive, Image as ImageIcon, Loader2, RefreshCw } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ExtractedPdfImage, extractEmbeddedPdfImages, packageImagesZip } from "@/lib/pdf/extract-images";
import { downloadBytes } from "@/lib/files/download";

export default function ExtractImagesPage() {
  const [fileName, setFileName] = useState("");
  const [images, setImages] = useState<ExtractedPdfImage[]>([]);
  const [hasScanned, setHasScanned] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setImages([]);
    setHasScanned(false);
    setIsScanning(true);
    const f = files[0];
    setFileName(f.name);
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const found = await extractEmbeddedPdfImages(bytes, (current, total) =>
        setProgress({ current, total })
      );
      setImages(found);
      setHasScanned(true);
    } catch (err: any) {
      setErrorMessage(`Failed to extract images: ${err?.message || "Invalid PDF"}`);
    } finally {
      setIsScanning(false);
      setProgress(null);
    }
  };

  const handleDownloadAll = async () => {
    if (images.length === 0) return;
    const zip = await packageImagesZip(images);
    downloadBytes(zip, fileName.replace(/\.pdf$/i, "") + "-images.zip", "application/zip");
  };

  const reset = () => {
    setFileName("");
    setImages([]);
    setHasScanned(false);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="extract-images"
      toolName="Extract Images from PDF"
      description="Pull embedded photos and raster graphics out of a PDF at their native pixel resolution."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {isScanning ? (
        <div className="flex flex-col items-center justify-center py-14 text-sm text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary mb-3" />
          <span>
            Scanning embedded image objects{progress ? ` (page ${progress.current}/${progress.total})` : "…"}
          </span>
        </div>
      ) : !hasScanned ? (
        <DropZone
          accept=".pdf"
          multiple={false}
          title="Drop your PDF to extract embedded images"
          subtitle="Extracts original photos and graphics without screenshotting pages"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="text-sm font-semibold text-foreground">{fileName}</p>
              <p className="text-xs text-muted-foreground">
                Found {images.length} embedded raster image{images.length === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {images.length > 0 && (
                <button type="button" onClick={handleDownloadAll} className="primary-button text-xs">
                  <FileArchive className="h-3.5 w-3.5" />
                  <span>Download All ({images.length}) as ZIP</span>
                </button>
              )}
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>New PDF</span>
              </button>
            </div>
          </div>

          {images.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-surface-subtle/40 p-10 text-center">
              <ImageIcon className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
              <p className="text-sm font-semibold text-foreground">No embedded raster images found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                This PDF may only contain text or vector graphics. To export full pages as images, use PDF to JPG.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {images.map((img) => (
                <div key={img.id} className="rounded-xl border border-border bg-surface-subtle/30 p-3 flex flex-col justify-between gap-3">
                  <div className="flex h-44 items-center justify-center overflow-hidden rounded-lg border border-border bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.dataUrl} alt={img.filename} className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{img.filename}</p>
                      <p className="text-[11px] text-muted-foreground">
                        Page {img.pageNumber} · {img.width}×{img.height} px
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBytes(img.pngBytes, img.filename, "image/png")}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium hover:border-primary"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>PNG</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </ToolPageLayout>
  );
}
