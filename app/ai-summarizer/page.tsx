"use client";

import { useState, useRef, useEffect } from "react";
import { Loader2, Download, RefreshCw, Copy, Check } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { extractPdfTextForContext } from "@/lib/ai/gemini";
import { summarizeDocument } from "@/lib/ai/summarize";
import { downloadBytes } from "@/lib/files/download";

export default function AiSummarizerPage() {
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const [file, setFile] = useState<File | null>(null);
  const [online, setOnline] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [mode, setMode] = useState<"quick" | "bullets" | "detailed">("quick");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [summary, setSummary] = useState("");
  const [copied, setCopied] = useState(false);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null); setSummary("");
    setFile(files[0]);
  };

  const handleRun = async () => {
    if (!file || (online && !apiKey.trim()) || isProcessing) return;
    const controller = new AbortController(); request.current?.abort(); request.current = controller;
    setIsProcessing(true);
    setErrorMessage(null);
    setSummary("");
    try {
      const buf = await file.arrayBuffer();
      const text = await extractPdfTextForContext(new Uint8Array(buf), controller.signal);
      controller.signal.throwIfAborted();
      if (!online) {
        const worker = new Worker(new URL("../../lib/ai/local-summary.worker.ts", import.meta.url));
        const abort = () => worker.terminate();
        controller.signal.addEventListener("abort", abort, { once: true });
        try {
          const result = await new Promise<string>((resolve, reject) => {
            controller.signal.addEventListener("abort", () => reject(new Error("Cancelled")), { once: true });
            worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.summary);
            worker.onerror = () => reject(new Error("Summary worker failed. Try a smaller PDF."));
            worker.postMessage({ text, mode });
          });
          if (!controller.signal.aborted) setSummary(result);
        } finally { worker.terminate(); controller.signal.removeEventListener("abort", abort); }
        return;
      }
      await summarizeDocument(apiKey.trim(), text, mode, token => { if (!controller.signal.aborted) setSummary(s => s + token); }, controller.signal);
    } catch (err: any) {
      if (!controller.signal.aborted) setErrorMessage(`Failed: ${err?.message || "Unknown error"}`);
    } finally {
      if (request.current === controller) { request.current = null; setIsProcessing(false); }
    }
  };

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(summary); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setErrorMessage("Copy failed."); }
  };

  const handleDownload = () => {
    if (!summary) return;
    const enc = new TextEncoder();
    downloadBytes(enc.encode(summary), "summary.txt", "text/plain;charset=utf-8");
  };

  const handleReset = () => { request.current?.abort(); setIsProcessing(false); setFile(null); setSummary(""); setErrorMessage(null); };

  return (
    <ToolPageLayout toolId="ai-summarizer" toolName="AI PDF Summarizer" description="Select key sentences on your device, or use Gemini for an AI-written summary.">
      <div className="space-y-6">
        {errorMessage && <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">{errorMessage}</div>}

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={online} disabled={isProcessing} onChange={e => { setOnline(e.target.checked); setSummary(""); }} /> Send extracted text to Google Gemini</label>
          {online && <label className="text-xs font-semibold">Gemini API key (kept in memory)
          <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} disabled={isProcessing} autoComplete="off" placeholder="Enter API key" className="rounded-lg border border-border bg-surface-base px-3 py-1.5 text-xs" /></label>}
        </div>

        {!file ? (
          <DropZone accept=".pdf" multiple={false} title="Drop your PDF here" subtitle="or browse" onFilesSelected={handleFileSelected} />
        ) : (
          <>
            <p className="text-xs text-muted-foreground">{file.name}</p>
            <div className="flex gap-3">
              <select aria-label="Summary length" disabled={isProcessing} value={mode} onChange={(e) => setMode(e.target.value as any)} className="rounded-lg border border-border bg-surface-base px-3 py-1.5 text-xs">
                <option value="quick">Quick (3-5 sentences)</option>
                <option value="bullets">Bullets (8-12 points)</option>
                <option value="detailed">Detailed</option>
              </select>
            </div>
            {isProcessing ? (
              <div className="flex flex-col items-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="mt-3 text-sm">Summarizing…</p></div>
            ) : (
              <button disabled={online && !apiKey.trim()} onClick={handleRun} className="rounded-lg bg-action-primary px-4 py-2 text-sm font-semibold text-action-primary-text hover:opacity-90">Summarize</button>
            )}
            {summary && !isProcessing && !errorMessage && (
              <div className="space-y-3">
                <textarea aria-label="PDF summary" readOnly value={summary} rows={12} className="w-full rounded-xl border border-border bg-muted/20 p-4 text-xs text-foreground resize-y" />
                <div className="flex gap-2">
                  <button onClick={handleCopy} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-subtle">
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} Copy
                  </button>
                  <button onClick={handleDownload} className="inline-flex items-center gap-1.5 rounded-lg bg-action-primary px-3 py-1.5 text-xs font-semibold text-action-primary-text hover:opacity-90">
                    <Download className="h-3.5 w-3.5" /> Download .txt
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <button onClick={handleReset} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
          <RefreshCw className="h-3 w-3" /> {isProcessing ? "Cancel" : "Start again"}
        </button>
      </div>
    </ToolPageLayout>
  );
}