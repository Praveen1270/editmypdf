"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DataConnection, Peer } from "peerjs";
import { Download, RefreshCw, Copy, Check } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { fileMessages, TransferReceiver, TRANSFER_LIMIT, type ReceivedFile } from "@/lib/files/peer-transfer";
import { downloadBlob } from "@/lib/files/download";

type Mode = "sender" | "receiver";
type Session = { peer?: Peer; connection?: DataConnection };

export default function P2PSharePage() {
  const [mode, setMode] = useState<Mode>("sender");
  const [files, setFiles] = useState<File[]>([]);
  const [peerId, setPeerId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [status, setStatus] = useState("Idle");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [receivedFiles, setReceivedFiles] = useState<ReceivedFile[]>([]);
  const [copied, setCopied] = useState(false);
  const active = useRef<Session | null>(null);

  const dispose = useCallback(() => {
    const previous = active.current;
    active.current = null;
    previous?.connection?.close();
    previous?.peer?.destroy();
  }, []);
  useEffect(() => dispose, [dispose]);

  async function start(role: Mode) {
    if (active.current) return;
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (role === "sender" && (!files.length || files.length > 100 || totalBytes > TRANSFER_LIMIT)) {
      setStatus("Choose up to 100 files totaling at most 150 MB.");
      return;
    }
    const session: Session = {};
    active.current = session;
    const current = () => active.current === session;
    const finish = (message: string) => {
      if (!current()) return;
      dispose();
      setPeerId(""); setBusy(false); setStatus(message);
    };
    const fail = (error: unknown) => finish(error instanceof Error ? error.message : "Transfer failed. Please reconnect.");
    setReceivedFiles([]); setProgress(0); setCopied(false); setBusy(true);
    setStatus(role === "sender" ? "Creating share code…" : "Connecting…");
    try {
      const { Peer } = await import("peerjs");
      if (!current()) return;
      const peer = new Peer();
      session.peer = peer;
      peer.on("error", fail);

      function connect(connection: DataConnection) {
        if (!current() || session.connection) {
          connection.on("open", () => connection.close());
          return;
        }
        session.connection = connection;
        const receiver = new TransferReceiver();
        let acknowledged = false;
        let awaitingReceipt = false;
        connection.on("error", fail);
        connection.on("close", () => {
          if (role === "receiver" && acknowledged) finish("Transfer complete.");
          else finish("Connection closed before the transfer was confirmed. Please reconnect.");
        });
        connection.on("open", async () => {
          if (!current()) return;
          setStatus(role === "sender" ? "Sending files…" : "Receiving files…");
          if (role === "receiver") return;
          let sent = 0;
          try {
            for await (const message of fileMessages(files)) {
              while (current() && connection.open && connection.dataChannel.bufferedAmount > 1024 * 1024) await new Promise(resolve => setTimeout(resolve, 40));
              if (!current() || !connection.open) return;
              if (message.type === "done") awaitingReceipt = true;
              connection.send(message);
              if (message.data) {
                sent += message.data.byteLength;
                setProgress(Math.min(99, Math.round(100 * sent / totalBytes)));
              }
            }
          } catch (error) { fail(error); }
        });
        connection.on("data", value => {
          if (!current()) return;
          try {
            if (role === "sender") {
              if (!awaitingReceipt || !value || typeof value !== "object" || !("type" in value) || value.type !== "received") throw new Error("Unexpected transfer confirmation.");
              setProgress(100);
              finish("Receiver confirmed all files.");
              return;
            }
            const complete = receiver.receive(value);
            setProgress(receiver.progress);
            if (complete) {
              acknowledged = true;
              setReceivedFiles(complete);
              connection.send({ type: "received" });
              setStatus("Transfer complete.");
            }
          } catch (error) { fail(error); }
        });
      }

      if (role === "sender") peer.on("connection", connect);
      peer.on("open", id => {
        if (!current()) return;
        if (role === "sender") { setPeerId(id); setStatus("Share this code with the intended receiver."); }
        else {
          try { connect(peer.connect(targetId.trim(), { reliable: true })); } catch (error) { fail(error); }
        }
      });
    } catch (error) { fail(error); }
  }

  async function handleCopy() {
    try { await navigator.clipboard.writeText(peerId); setCopied(true); }
    catch { setStatus("Select and copy the share code manually."); }
  }

  function handleReset() {
    dispose();
    setBusy(false); setCopied(false); setFiles([]); setPeerId(""); setTargetId(""); setStatus("Idle"); setProgress(0); setReceivedFiles([]);
  }

  function changeMode(next: Mode) {
    if (mode !== next) { handleReset(); setMode(next); }
  }

  return (
    <ToolPageLayout toolId="p2p-share" toolName="P2P Share" description="Send files directly from one browser to another with no server upload.">
      <div className="space-y-6">
        <div className="flex gap-2">
          <button onClick={() => changeMode("sender")} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${mode === "sender" ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"}`}>Sender</button>
          <button onClick={() => changeMode("receiver")} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${mode === "receiver" ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"}`}>Receiver</button>
        </div>

        {mode === "sender" && (
          <div className="space-y-4">
            <DropZone accept="*/*" multiple={true} title="Drop files to send" subtitle="Up to 100 files · 150 MB combined" disabled={busy} onFilesSelected={setFiles} />
            {files.length > 0 && <p className="break-words text-sm">{files.map(file => file.name).join(", ")}</p>}
            <button disabled={busy || !files.length} onClick={() => void start("sender")} className="rounded-lg bg-action-primary px-4 py-2 text-sm font-semibold text-action-primary-text hover:opacity-90">Start Sending</button>
            {peerId && (
              <div className="rounded-xl border border-border bg-surface-raised p-4 text-xs space-y-2">
                <p className="font-semibold">Your code:</p>
                <div className="flex items-center gap-2">
                  <code className="rounded bg-muted/20 px-2 py-1 font-mono">{peerId}</code>
                  <button aria-label="Copy share code" onClick={handleCopy} className="rounded border border-border p-1.5">{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}</button>
                </div>
                <p className="text-muted-foreground">Share this code with the receiver.</p>
              </div>
            )}
            <p role="status" className="text-xs text-muted-foreground">Status: {status} {progress > 0 ? `(${progress}%)` : ""}</p>
          </div>
        )}

        {mode === "receiver" && (
          <div className="space-y-4">
            <input aria-label="Sender code" disabled={busy} value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="Enter sender code" className="w-full rounded-lg border border-border bg-surface-base px-3 py-1.5 text-xs font-mono" />
            <button disabled={busy || !targetId.trim()} onClick={() => void start("receiver")} className="rounded-lg bg-action-primary px-4 py-2 text-sm font-semibold text-action-primary-text hover:opacity-90">Connect & Receive</button>
            <p role="status" className="text-xs text-muted-foreground">Status: {status} {progress > 0 ? `(${progress}%)` : ""}</p>
            {receivedFiles.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold">Received files:</p>
                {receivedFiles.map((f, i) => (
                  <button key={i} onClick={() => downloadBlob(f.blob, f.name)} className="flex items-center gap-2 rounded-lg border border-border p-2 text-xs hover:bg-surface-subtle">
                    <Download className="h-3.5 w-3.5" /> {f.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <button onClick={handleReset} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
          <RefreshCw className="h-3 w-3" /> Reset
        </button>
      </div>
    </ToolPageLayout>
  );
}
