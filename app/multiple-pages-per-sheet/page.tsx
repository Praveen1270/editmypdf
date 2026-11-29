"use client";

import { useState } from "react";
import { AlertCircle, FileText, Grid2x2, Loader2 } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { imposeNupPdf } from "@/lib/pdf/nup";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

const PRESETS = [
  { label: "2 per sheet", cols: 2, rows: 1 },
  { label: "4 per sheet", cols: 2, rows: 2 },
  { label: "6 per sheet", cols: 3, rows: 2 },
  { label: "9 per sheet", cols: 3, rows: 3 },
  { label: "16 per sheet", cols: 4, rows: 4 },
];

export default function MultiplePagesPerSheetPage() {
  const [file, setFile] = useState<{ name: string; size: number; bytes: Uint8Array; pageCount: number } | null>(null);
  const [cols, setCols] = useState(2);
  const [rows, setRows] = useState(2);
  const [sheetSize, setSheetSize] = useState<"a4" | "letter">("a4");
  const [orientation, setOrientation] = useState<"auto" | "portrait" | "landscape">("auto");
  const [drawBorder, setDrawBorder] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; outputPages: number } | null>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResult(null);
    const f = files[0];
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const info = await getPdfInfo(bytes);
      setFile({ name: f.name, size: f.size, bytes, pageCount: info.pageCount });
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "Invalid PDF"}`);
    }
  };

  const handleRun = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const out = await imposeNupPdf(file.bytes, {
        cols,
        rows,
        sheetSize,
        orientation,
        drawBorder,
      });
      setResult(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to create multi-page sheet.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="multiple-pages-per-sheet"
      toolName="Print Multiple PDF Pages Per Sheet"
      description="Place 2, 4, 6, 9, 16, or a custom grid of PDF pages on a single sheet to save paper. Nothing is uploaded."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {result && file ? (
        <ResultCard
          filename={file.name.replace(/\.pdf$/i, "") + `-${cols * rows}up.pdf`}
          filesize={result.bytes.byteLength}
          pdfBytes={result.bytes}
          notes={`Imposed ${file.pageCount} source pages onto ${result.outputPages} sheet(s) (${cols}×${rows}).`}
          onDownload={(n) => downloadBytes(result.bytes, n || "nup.pdf")}
          onReset={reset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Select PDF File"
          subtitle="2, 4, 6, 9, 16 or a custom grid · Nothing is uploaded"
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
                  {formatFileSize(file.size)} · {file.pageCount} page(s) →{" "}
                  {Math.ceil(file.pageCount / (cols * rows))} output sheet(s)
                </p>
              </div>
            </div>
            <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-destructive">
              Change file
            </button>
          </div>

          <div className="space-y-4 rounded-xl border border-border bg-surface-subtle/40 p-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                Pages Per Sheet Preset
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => {
                  const active = cols === p.cols && rows === p.rows;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setCols(p.cols);
                        setRows(p.rows);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4 text-xs">
              <div>
                <label className="block text-muted-foreground mb-1">Columns</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={cols}
                  onChange={(e) => setCols(Math.max(1, Math.min(6, parseInt(e.target.value, 10) || 1)))}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground"
                />
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">Rows</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={rows}
                  onChange={(e) => setRows(Math.max(1, Math.min(6, parseInt(e.target.value, 10) || 1)))}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground"
                />
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">Paper Size</label>
                <select
                  value={sheetSize}
                  onChange={(e) => setSheetSize(e.target.value as "a4" | "letter")}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground"
                >
                  <option value="a4">A4</option>
                  <option value="letter">US Letter</option>
                </select>
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">Orientation</label>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as "auto" | "portrait" | "landscape")}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground"
                >
                  <option value="auto">Auto</option>
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={drawBorder}
                onChange={(e) => setDrawBorder(e.target.checked)}
              />
              <span>Draw subtle borders around each mini-page</span>
            </label>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleRun}
            className="primary-button w-full"
          >
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Grid2x2 className="h-4 w-4" />}
            <span>Create {cols * rows}-Up PDF</span>
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
