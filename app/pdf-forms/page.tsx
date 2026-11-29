"use client";

import { useState, useEffect, useRef } from "react";
import {
  FileText,
  Loader2,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  CheckSquare,
  FormInput,
  Radio,
  SlidersHorizontal,
} from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { listFormFields, fillForm, FormFieldInfo } from "@/lib/pdf/forms";
import { getPdfInfo, renderPdfPageToCanvas } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function PdfFormsPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);
  const [fields, setFields] = useState<FormFieldInfo[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [fieldFilter, setFieldFilter] = useState<string>("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<any>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResultBytes(null);
    const f = files[0];
    try {
      const buffer = await f.arrayBuffer();
      const uint8 = new Uint8Array(buffer);
      const info = await getPdfInfo(uint8);
      const flds = await listFormFields(uint8);

      setFile({
        name: f.name,
        size: f.size,
        bytes: uint8,
        pageCount: info.pageCount,
      });
      setFields(flds);
      setCurrentPage(1);

      const initialValues: Record<string, string> = {};
      flds.forEach((fld) => {
        initialValues[fld.name] = fld.value || "";
      });
      setValues(initialValues);
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF form: ${err?.message || "File error"}`);
    }
  };

  useEffect(() => {
    if (!file || !canvasRef.current) return;
    let cancelled = false;

    async function renderPage() {
      if (!file || !canvasRef.current) return;
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            /* ignore */
          }
        }
        await renderPdfPageToCanvas(file.bytes, currentPage, canvasRef.current, 1.2);
      } catch (err: any) {
        if (!cancelled && err?.name !== "RenderingCancelledException") {
          console.error("Preview render failed:", err);
        }
      }
    }

    renderPage();
    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          /* ignore */
        }
      }
    };
  }, [file, currentPage]);

  const handleRun = async () => {
    if (!file) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const out = await fillForm(file.bytes, values);
      setResultBytes(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to fill form.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!resultBytes || !file) return;
    downloadBytes(
      resultBytes,
      file.name.replace(/\.pdf$/i, "") + "-filled.pdf",
      "application/pdf"
    );
  };

  const handleReset = () => {
    setFile(null);
    setFields([]);
    setValues({});
    setResultBytes(null);
    setErrorMessage(null);
    setCurrentPage(1);
  };

  const filteredFields = fields.filter((f) =>
    f.name.toLowerCase().includes(fieldFilter.toLowerCase())
  );

  return (
    <ToolPageLayout
      toolId="pdf-forms"
      toolName="PDF Forms"
      description="Inspect, fill, and complete interactive PDF form fields with live preview."
    >
      {/* Top Error Notice if any (visible across all states) */}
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
          filename={file.name.replace(/\.pdf$/i, "") + "-filled.pdf"}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          fileExtension=".pdf"
          notes={`Form saved with ${fields.length} detected fields.`}
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Drop your PDF form here"
          subtitle="or browse to detect and fill interactive fields"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-6">
          {/* Header file info */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-primary" />
              <div>
                <p className="font-semibold text-foreground text-sm">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)} · {file.pageCount} page{file.pageCount === 1 ? "" : "s"} · {fields.length} form field{fields.length === 1 ? "" : "s"}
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

          {fields.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface-subtle p-8 text-center">
              <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
              <h3 className="text-sm font-semibold text-foreground">No interactive form fields found</h3>
              <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
                This document does not appear to contain standard AcroForm interactive fields. To add text or fill static lines, use the <strong>Edit PDF</strong> or <strong>Add Text</strong> tool instead.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Form Fields Panel */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Detected Form Fields ({fields.length})
                  </h3>
                  {fields.length > 5 && (
                    <input
                      type="text"
                      placeholder="Filter fields…"
                      value={fieldFilter}
                      onChange={(e) => setFieldFilter(e.target.value)}
                      className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring w-36"
                    />
                  )}
                </div>

                <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                  {filteredFields.map((f) => {
                    const val = values[f.name] ?? "";
                    const isChecked = val === "true" || val === "1" || val.toLowerCase() === "yes" || val.toLowerCase() === "on";

                    return (
                      <div
                        key={f.name}
                        className="rounded-xl border border-border bg-surface p-3.5 transition-colors focus-within:border-primary/50"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label className="text-xs font-semibold text-foreground truncate" title={f.name}>
                            {f.name}
                          </label>
                          <div className="flex items-center gap-1 shrink-0">
                            {f.isReadOnly && (
                              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                Read-Only
                              </span>
                            )}
                            <span className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                              {f.type.replace("PDF", "")}
                            </span>
                          </div>
                        </div>

                        {/* Matching Control per Field Type */}
                        {f.type === "PDFCheckBox" ? (
                          <label className="inline-flex items-center gap-2 cursor-pointer mt-1">
                            <input
                              type="checkbox"
                              disabled={f.isReadOnly}
                              checked={isChecked}
                              onChange={(e) =>
                                setValues((prev) => ({
                                  ...prev,
                                  [f.name]: e.target.checked ? "true" : "false",
                                }))
                              }
                              className="h-4 w-4 rounded border-border text-primary focus:ring-ring"
                            />
                            <span className="text-xs text-foreground">
                              {isChecked ? "Checked" : "Unchecked"}
                            </span>
                          </label>
                        ) : f.type === "PDFRadioGroup" && f.options && f.options.length > 0 ? (
                          <div className="flex flex-wrap gap-2 mt-1">
                            {f.options.map((opt) => (
                              <label
                                key={opt}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs cursor-pointer transition ${
                                  val === opt
                                    ? "border-primary bg-primary/10 text-primary font-medium"
                                    : "border-border bg-surface text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={f.name}
                                  disabled={f.isReadOnly}
                                  value={opt}
                                  checked={val === opt}
                                  onChange={() =>
                                    setValues((prev) => ({ ...prev, [f.name]: opt }))
                                  }
                                  className="sr-only"
                                />
                                <Radio className="h-3 w-3" />
                                <span>{opt}</span>
                              </label>
                            ))}
                          </div>
                        ) : f.type === "PDFDropdown" && f.options && f.options.length > 0 ? (
                          <select
                            disabled={f.isReadOnly}
                            value={val}
                            onChange={(e) =>
                              setValues((prev) => ({ ...prev, [f.name]: e.target.value }))
                            }
                            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            <option value="">-- Select an option --</option>
                            {f.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            disabled={f.isReadOnly}
                            value={val}
                            onChange={(e) =>
                              setValues((prev) => ({ ...prev, [f.name]: e.target.value }))
                            }
                            placeholder="Enter field value…"
                            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:bg-muted/50 disabled:cursor-not-allowed"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <button
                    onClick={handleRun}
                    disabled={isProcessing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-action-primary px-6 py-2.5 text-sm font-semibold text-action-primary-text shadow-sm transition hover:opacity-90 disabled:opacity-50 w-full sm:w-auto"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Saving Form…</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Save &amp; Download Filled PDF</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right Column: Interactive Document Page Preview */}
              <div className="lg:col-span-5 rounded-xl border border-border bg-surface-subtle p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-foreground">
                  <span>Document Preview</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="p-1 rounded border border-border bg-surface hover:bg-surface-raised disabled:opacity-40"
                      title="Previous page"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span>
                      Page {currentPage} of {file.pageCount}
                    </span>
                    <button
                      type="button"
                      disabled={currentPage >= file.pageCount}
                      onClick={() => setCurrentPage((p) => Math.min(file.pageCount, p + 1))}
                      className="p-1 rounded border border-border bg-surface hover:bg-surface-raised disabled:opacity-40"
                      title="Next page"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex justify-center overflow-auto max-h-[500px] rounded-lg border border-border bg-white shadow-sm p-2">
                  <canvas ref={canvasRef} className="max-w-full h-auto object-contain" />
                </div>
                <p className="text-[11px] text-muted-foreground text-center">
                  Changes made in the left panel are applied into interactive fields on download.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </ToolPageLayout>
  );
}
