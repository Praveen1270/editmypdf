"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, FileText, HardDrive, Loader2, RefreshCw } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { analyzePdfSize, PdfSizeAnalysis } from "@/lib/pdf/size-analyzer";
import { formatFileSize } from "@/lib/utils";

export default function PdfSizeAnalyzerPage() {
  const [fileName, setFileName] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PdfSizeAnalysis | null>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setAnalysis(null);
    setIsAnalyzing(true);
    const f = files[0];
    setFileName(f.name);
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const res = await analyzePdfSize(bytes);
      setAnalysis(res);
    } catch (err: any) {
      setErrorMessage(`Could not inspect "${f.name}": ${err?.message || "Invalid PDF"}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setFileName("");
    setAnalysis(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="pdf-size-analyzer"
      toolName="Why Is My PDF So Big?"
      description="Large scans, embedded fonts and earlier revisions can make a PDF heavy. Inspect the file locally to see which objects account for the most bytes."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {isAnalyzing ? (
        <div className="flex flex-col items-center justify-center py-14 text-sm text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary mb-3" />
          <span>Inspecting internal PDF object streams…</span>
        </div>
      ) : !analysis ? (
        <DropZone
          accept=".pdf"
          multiple={false}
          title="Choose a PDF to analyse"
          subtitle="The file is read in your browser and never uploaded"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{fileName}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(analysis.totalBytes)} · {analysis.pageCount} page(s) · {analysis.revisionCount} save revision(s)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/compress-pdf" className="primary-button text-xs">
                <span>Shrink with Compress PDF</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Inspect another</span>
              </button>
            </div>
          </div>

          {/* Breakdown Bars */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Space Breakdown by Component
            </h3>
            <div className="space-y-2.5">
              {analysis.categories.map((cat) => (
                <div key={cat.id} className="rounded-xl border border-border bg-surface-subtle/40 p-3.5">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-foreground">{cat.label}</span>
                    <span className="font-mono text-muted-foreground">
                      {formatFileSize(cat.bytes)} ({cat.percent}%) · {cat.note}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-raised">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${Math.max(cat.bytes > 0 ? 2 : 0, Math.min(100, cat.percent))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommendations */}
          <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-2">
            <h3 className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <HardDrive className="h-4 w-4 text-primary" />
              <span>What Will Shrink This PDF</span>
            </h3>
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              {analysis.recommendations.map((rec, i) => (
                <li key={i}>• {rec}</li>
              ))}
            </ul>
          </div>

          {/* Largest Objects Table */}
          {analysis.largestObjects.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                Largest Internal Streams
              </h3>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-surface-subtle text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">Object</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium">Details</th>
                      <th className="px-3 py-2 font-medium text-right">Size</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {analysis.largestObjects.map((obj) => (
                      <tr key={`${obj.objectNumber}-${obj.type}`}>
                        <td className="px-3 py-2 font-mono text-muted-foreground">#{obj.objectNumber}</td>
                        <td className="px-3 py-2 font-medium text-foreground">{obj.type}</td>
                        <td className="px-3 py-2 text-muted-foreground">{obj.detail}</td>
                        <td className="px-3 py-2 font-mono text-right text-foreground">{formatFileSize(obj.bytes)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </ToolPageLayout>
  );
}
