"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, AudioLines, Loader2, Mic, MicOff, Sparkles, Upload } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { txtToPdf } from "@/lib/pdf/txt-to-pdf";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

interface Segment {
  time: string;
  text: string;
}

export default function AudioToPdfPage() {
  const [tab, setTab] = useState<"upload" | "mic">("upload");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [language, setLanguage] = useState("en-US");
  const [apiKey, setApiKey] = useState("");
  const [segments, setSegments] = useState<Segment[]>([]);
  const [manualText, setManualText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);

  const recognitionRef = useRef<any>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      try {
        recognitionRef.current?.stop();
      } catch {
        /* ignore */
      }
    };
  }, [audioUrl]);

  const formatTimestamp = (ms: number) => {
    const sec = Math.max(0, Math.floor(ms / 1000));
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `[${m}:${s}]`;
  };

  const handleAudioFiles = (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setPdfBytes(null);
    const f = files[0];
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioFile(f);
    setAudioUrl(URL.createObjectURL(f));
  };

  const toggleRecording = () => {
    setErrorMessage(null);
    if (isRecording) {
      try {
        recognitionRef.current?.stop();
      } catch {
        /* ignore */
      }
      setIsRecording(false);
      return;
    }

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setErrorMessage("Live microphone speech recognition is not supported in this browser. Try Chrome or Edge, or type/upload audio below.");
      return;
    }

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = language;
    startTimeRef.current = Date.now();

    rec.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          const transcript = event.results[i][0].transcript.trim();
          if (transcript) {
            const stamp = formatTimestamp(Date.now() - startTimeRef.current);
            setSegments((prev) => [...prev, { time: stamp, text: transcript }]);
          }
        }
      }
    };
    rec.onerror = (e: any) => {
      setErrorMessage(`Speech recognition error: ${e?.error || "Microphone unavailable"}`);
      setIsRecording(false);
    };
    rec.onend = () => setIsRecording(false);

    recognitionRef.current = rec;
    try { rec.start(); setIsRecording(true); } catch (error: any) { setErrorMessage(error?.message || "Could not start microphone recognition."); }
  };

  const transcribeWithGemini = async () => {
    if (!audioFile || !apiKey.trim()) return;
    setIsTranscribing(true);
    setErrorMessage(null);
    try {
      const buf = await audioFile.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = "";
      for (let i = 0; i < bytes.length; i += 8192) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      }
      const b64 = btoa(binary);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: "Transcribe this audio accurately with [MM:SS] timestamps per paragraph." },
                  { inlineData: { mimeType: audioFile.type || "audio/mp3", data: b64 } },
                ],
              },
            ],
          }),
        }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `Gemini API returned ${res.status}`);
      }
      const data = await res.json();
      const outText = (data?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("");
      if (!outText.trim()) throw new Error("The transcription service returned no text.");
      setManualText(outText.trim());
    } catch (err: any) {
      setErrorMessage(err?.message || "Transcription failed.");
    } finally {
      setIsTranscribing(false);
    }
  };

  const combinedTranscript = [
    ...segments.map((s) => `${s.time} ${s.text}`),
    manualText.trim(),
  ]
    .filter(Boolean)
    .join("\n\n");

  const handleExportPdf = async () => {
    if (!combinedTranscript.trim()) {
      setErrorMessage("Record dictation, transcribe audio, or enter transcript text first.");
      return;
    }
    setIsExporting(true);
    setErrorMessage(null);
    try {
      const header = `Audio Transcript (${audioFile ? audioFile.name : "Live Dictation"})\nGenerated: ${new Date().toLocaleString()}\n\n`;
      const out = await txtToPdf(header + combinedTranscript, { fontFamily: "sans", fontSize: 11 });
      setPdfBytes(out);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to generate transcript PDF.");
    } finally {
      setIsExporting(false);
    }
  };

  const reset = () => {
    setAudioFile(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setSegments([]);
    setManualText("");
    setPdfBytes(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="audio-to-pdf"
      toolName="Audio to PDF"
      description="Dictate live speech with timestamps or load an audio recording to create a clean, selectable PDF transcript."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {pdfBytes ? (
        <ResultCard
          filename={(audioFile ? audioFile.name.replace(/\.[^.]+$/, "") : "audio-transcript") + ".pdf"}
          filesize={pdfBytes.byteLength}
          pdfBytes={pdfBytes}
          notes="Generated selectable transcript PDF."
          onDownload={(n) => downloadBytes(pdfBytes, n || "audio-transcript.pdf")}
          onReset={reset}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-border bg-surface-subtle p-1">
              <button
                type="button"
                onClick={() => setTab("upload")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === "upload" ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground"
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload a file</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("mic")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === "mic" ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground"
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Record mic</span>
              </button>
            </div>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Speech language"
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground"
            >
              <option value="en-US">English (US)</option>
              <option value="en-IN">English (India)</option>
              <option value="en-GB">English (UK)</option>
              <option value="hi-IN">Hindi</option>
              <option value="es-ES">Spanish</option>
              <option value="fr-FR">French</option>
              <option value="de-DE">German</option>
            </select>
          </div>

          {tab === "upload" ? (
            !audioFile ? (
              <DropZone
                accept=".mp3,.wav,.m4a,.ogg,.flac,.webm,.aac,.opus,audio/*"
                multiple={false}
                title="Drop an audio file (MP3, WAV, M4A, OGG, WebM)"
                subtitle="Play back locally with timestamped transcript or optional Gemini transcription"
                onFilesSelected={handleAudioFiles}
              />
            ) : (
              <div className="space-y-4 rounded-xl border border-border bg-surface-subtle/40 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">
                    {audioFile.name} ({formatFileSize(audioFile.size)})
                  </span>
                  <button type="button" onClick={reset} className="text-muted-foreground hover:text-destructive">
                    Change audio
                  </button>
                </div>
                {audioUrl && <audio controls src={audioUrl} className="w-full" />}

                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Optional Gemini API Key to auto-transcribe audio file…"
                    className="flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-mono"
                  />
                  <button
                    type="button"
                    disabled={isTranscribing || !apiKey.trim()}
                    onClick={transcribeWithGemini}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold hover:border-primary disabled:opacity-50"
                  >
                    {isTranscribing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-primary" />}
                    <span>Auto-Transcribe Audio</span>
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="rounded-xl border border-border bg-surface-subtle/40 p-6 text-center space-y-3">
              <button
                type="button"
                onClick={toggleRecording}
                className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition ${
                  isRecording
                    ? "bg-destructive text-destructive-foreground animate-pulse"
                    : "bg-primary text-primary-foreground"
                }`}
              >
                {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                <span>{isRecording ? "Stop Dictation" : "Start Live Dictation"}</span>
              </button>
              <p className="text-xs text-muted-foreground">
                Speaks directly into timestamped transcript segments below.
              </p>
            </div>
          )}

          {segments.length > 0 && (
            <div className="rounded-xl border border-border bg-surface p-3 space-y-1.5 max-h-48 overflow-y-auto text-xs">
              {segments.map((seg, i) => (
                <div key={i} className="flex gap-2">
                  <span className="font-mono text-primary shrink-0">{seg.time}</span>
                  <span className="text-foreground">{seg.text}</span>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-foreground">
              Transcript Editor (optional timestamps or notes)
            </label>
            <textarea
              rows={6}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="[00:00] Enter or refine transcript text here…"
              className="w-full rounded-xl border border-border bg-surface p-3 text-xs text-foreground"
            />
          </div>

          <button
            type="button"
            disabled={isExporting || !combinedTranscript.trim()}
            onClick={handleExportPdf}
            className="primary-button w-full"
          >
            {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <AudioLines className="h-4 w-4" />}
            <span>Export Transcript as PDF</span>
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
