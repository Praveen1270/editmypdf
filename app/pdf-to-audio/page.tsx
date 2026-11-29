"use client";

import { useEffect, useState, useRef } from "react";
import { AlertCircle, Download, FileText, Pause, Play, RefreshCw, Square, Volume2 } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { getPdfJs } from "@/lib/pdf/pdf-loader";
import { downloadBytes } from "@/lib/files/download";
import { speechChunks } from "@/lib/audio/speech";
import { formatFileSize } from "@/lib/utils";

export default function PdfToAudioPage() {
  const generation = useRef(0);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [pagesText, setPagesText] = useState<string[]>([]);
  const [activePage, setActivePage] = useState(0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState("");
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0) {
        const def = list.find((v) => v.default) || list[0];
        setSelectedVoiceUri(current => current || def.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      generation.current++;
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    generation.current++; setPagesText([]);
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
    const f = files[0];
    setFileName(f.name);
    setFileSize(f.size);
    try {
      const pdfjs = await getPdfJs();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
      try {
      const list: string[] = [];
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p);
        const tc = await page.getTextContent();
        list.push((tc.items as any[]).map((i) => i.str || "").join(" ").replace(/\s+/g, " ").trim());
      }

      if (list.every((t) => !t)) {
        setErrorMessage("No selectable text found in this PDF. Run Searchable PDF (OCR) first on scanned files.");
      } else {
        setPagesText(list);
        setActivePage(0);
      }
      } finally { await doc.destroy(); }
    } catch (err: any) {
      setErrorMessage(`Failed to read PDF: ${err?.message || "Invalid PDF"}`);
    }
  };

  const speakFromPage = (pageIdx: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setErrorMessage("Your browser does not support Web Speech synthesis.");
      return;
    }
    window.speechSynthesis.cancel();
    const currentGeneration = ++generation.current;
    const queue = pagesText.flatMap((text, page) => page < pageIdx ? [] : speechChunks(text).map(text => ({page,text})));
    if (!queue.length) { setIsSpeaking(false); return; }
    const voice = voices.find(v => v.voiceURI === selectedVoiceUri);
    const next = (index: number) => {
      if (generation.current !== currentGeneration) return;
      if (index >= queue.length) { setIsSpeaking(false); setIsPaused(false); return; }
      const item = queue[index], utter = new SpeechSynthesisUtterance(item.text);
      if (voice) utter.voice = voice; utter.rate = rate; utter.pitch = pitch;
      utter.onend = () => next(index + 1);
      utter.onerror = event => { if (generation.current === currentGeneration) { setIsSpeaking(false); setIsPaused(false); if (event.error !== "canceled" && event.error !== "interrupted") setErrorMessage("Speech playback failed: " + event.error); } };
      setActivePage(item.page); window.speechSynthesis.speak(utter);
    };
    setIsSpeaking(true); setIsPaused(false); next(0);
  };

  const handlePlayPause = () => {
    if (!isSpeaking) {
      speakFromPage(activePage);
      return;
    }
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const handleStop = () => {
    generation.current++;
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  };

  const reset = () => {
    handleStop();
    setPagesText([]);
    setFileName("");
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="pdf-to-audio"
      toolName="PDF to Audio"
      description="Listen to any PDF read aloud using your browser's built-in speech engine with voice and speed controls."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {pagesText.length === 0 ? (
        <DropZone
          accept=".pdf"
          multiple={false}
          title="Drop a PDF to listen aloud"
          subtitle="Uses your device's built-in speech voices — zero upload"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{fileName}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(fileSize)} · {pagesText.length} page(s)
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadBytes(
                    new TextEncoder().encode(pagesText.map((t, i) => `--- Page ${i + 1} ---\n${t}`).join("\n\n")),
                    fileName.replace(/\.pdf$/i, "") + "-script.txt",
                    "text/plain"
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-subtle"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Script</span>
              </button>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>New PDF</span>
              </button>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="rounded-xl border border-border bg-surface-subtle/40 p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={handlePlayPause} className="primary-button text-xs">
                {isSpeaking && !isPaused ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{isSpeaking ? (isPaused ? "Resume" : "Pause") : `Play Page ${activePage + 1}`}</span>
              </button>
              <button
                type="button"
                onClick={handleStop}
                disabled={!isSpeaking}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground disabled:opacity-40"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Stop</span>
              </button>
              <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                <Volume2 className="h-4 w-4 text-primary" />
                Page {activePage + 1} of {pagesText.length}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div>
                <label className="block font-semibold text-foreground mb-1">Voice</label>
                <select
                  value={selectedVoiceUri}
                  onChange={(e) => setSelectedVoiceUri(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5"
                >
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-foreground mb-1">Speed ({rate.toFixed(1)}×)</label>
                <input type="range" min={0.5} max={2.0} step={0.1} value={rate} onChange={(e) => setRate(parseFloat(e.target.value))} className="w-full" />
              </div>
              <div>
                <label className="block font-semibold text-foreground mb-1">Pitch ({pitch.toFixed(1)})</label>
                <input type="range" min={0.6} max={1.6} step={0.1} value={pitch} onChange={(e) => setPitch(parseFloat(e.target.value))} className="w-full" />
              </div>
            </div>
          </div>

          {/* Page Selector & Text Reader */}
          <div className="flex flex-wrap gap-1.5">
            {pagesText.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => speakFromPage(idx)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  activePage === idx
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground"
                }`}
              >
                Page {idx + 1}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-border bg-surface p-4 text-sm leading-relaxed text-foreground max-h-72 overflow-y-auto">
            {pagesText[activePage] || "(No text on this page)"}
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
