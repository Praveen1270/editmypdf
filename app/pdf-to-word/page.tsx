"use client";

import { useState } from "react";
import {
  FileText,
  Loader2,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Sliders,
  AlignLeft,
  LayoutTemplate,
} from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { ToolContent } from "@/components/tools/ToolContent";
import { TOOL_CONTENT } from "@/lib/tool-content";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { pdfToWord } from "@/lib/pdf/pdf-to-word";
import { getPdfInfo } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function PdfToWordPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);

  const [mode, setMode] = useState<"flow" | "fidelity">("flow");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResultBytes(null);
    const f = files[0];
    try {
      const buf = await f.arrayBuffer();
      const uint8 = new Uint8Array(buf);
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
    try {
      const bytes = await pdfToWord(file.bytes, { mode });
      setResultBytes(bytes);
    } catch (err: any) {
      setErrorMessage(`Failed: ${err?.message || "Conversion failed"}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!resultBytes || !file) return;
    downloadBytes(
      resultBytes,
      file.name.replace(/\.pdf$/i, "") + ".docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
  };

  const handleReset = () => {
    setFile(null);
    setResultBytes(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="pdf-to-word"
      toolName="PDF to Word"
      description="Convert a PDF's text into an editable Word document with selectable layout modes."
      content={<ToolContent data={TOOL_CONTENT["pdf-to-word"]} />}
    >
      {/* Global Error Notice */}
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
          filename={file.name.replace(/\.pdf$/i, "") + ".docx"}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          fileExtension=".docx"
          notes={`Converted to Word (${mode === "flow" ? "Continuous Flow mode" : "Page Fidelity mode"}).`}
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF here"
          subtitle="or browse to convert to editable Word (.docx)"
          onFilesSelected={handleFileSelected}
        />
      ) : (
        <div className="space-y-6">
          {/* Header File Info */}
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

          {/* Conversion Mode Selection */}
          <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5" />
              Word Conversion Mode
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label
                className={`relative flex flex-col p-4 rounded-xl border cursor-pointer transition ${
                  mode === "flow"
                    ? "border-primary bg-primary/5 shadow-xs"
                    : "border-border bg-surface hover:bg-surface-subtle"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
                    <AlignLeft className="h-4 w-4 text-primary" />
                    <span>Flow Mode (Recommended)</span>
                  </div>
                  <input
                    type="radio"
                    name="word-mode"
                    value="flow"
                    checked={mode === "flow"}
                    onChange={() => setMode("flow")}
                    className="sr-only"
                  />
                  {mode === "flow" && <CheckCircle2 className="h-4 w-4 text-primary" />}
                </div>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Reconstructs continuous text paragraphs, headings, and lists. Ideal for standard reports, essays, and documents you plan to heavily rewrite.
                </p>
              </label>

              <label
                className={`relative flex flex-col p-4 rounded-xl border cursor-pointer transition ${
                  mode === "fidelity"
                    ? "border-primary bg-primary/5 shadow-xs"
                    : "border-border bg-surface hover:bg-surface-subtle"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
                    <LayoutTemplate className="h-4 w-4 text-primary" />
                    <span>Fidelity Mode</span>
                  </div>
                  <input
                    type="radio"
                    name="word-mode"
                    value="fidelity"
                    checked={mode === "fidelity"}
                    onChange={() => setMode("fidelity")}
                    className="sr-only"
                  />
                  {mode === "fidelity" && <CheckCircle2 className="h-4 w-4 text-primary" />}
                </div>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Preserves line indents, page sections, margins, and geometric spacing per PDF page. Ideal for structured forms, invoices, and fixed columns.
                </p>
              </label>
            </div>
          </div>

          {/* Action Trigger */}
          {isProcessing ? (
            <div className="flex items-center gap-3 py-4 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span>Converting PDF to Word (.docx)…</span>
            </div>
          ) : (
            <button
              onClick={handleRun}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-action-primary px-6 py-2.5 text-sm font-semibold text-action-primary-text shadow-sm transition hover:opacity-90 w-full sm:w-auto"
            >
              <FileText className="h-4 w-4" />
              <span>Convert to Word Document</span>
            </button>
          )}
        </div>
      )}
    </ToolPageLayout>
  );
}
