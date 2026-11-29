"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { PenTool, Eraser, Trash2, Download, RefreshCw, Copy, Check } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";

import type { DataConnection, Peer } from "peerjs";
import { downloadBlob } from "@/lib/files/download";
import { readBoardMessage, MAX_STROKES, MAX_STROKE_POINTS, MAX_BOARD_POINTS, type Stroke } from "@/lib/files/whiteboard";

type Session = { peer?: Peer; conn?: DataConnection };

export default function WhiteboardPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState("#000000");
  const [size, setSize] = useState(4);
  const [eraser, setEraser] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [peerId, setPeerId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [status, setStatus] = useState("Idle");
  const [copied, setCopied] = useState(false);
  const sessionRef = useRef<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const pointCount = useRef(0);

  const dispose = useCallback(() => {
    const previous = sessionRef.current;
    sessionRef.current = null;
    previous?.conn?.close();
    previous?.peer?.destroy();
  }, []);
  useEffect(() => dispose, [dispose]);
  const drawingRef = useRef<Stroke | null>(null);
  const strokesRef = useRef<Stroke[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const s of strokes) {
      ctx.strokeStyle = s.eraser ? "#ffffff" : s.color;
      ctx.lineWidth = s.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      s.points.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      if (s.points.length === 1) ctx.lineTo(s.points[0].x + 0.01, s.points[0].y);
      ctx.stroke();
    }
  }, [strokes]);

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    let cx: number, cy: number;
    if ("touches" in e) {
      cx = e.touches[0].clientX; cy = e.touches[0].clientY;
    } else {
      cx = (e as React.MouseEvent).clientX; cy = (e as React.MouseEvent).clientY;
    }
    return { x: Math.min(canvas.width, Math.max(0,(cx - rect.left) * scaleX)), y: Math.min(canvas.height, Math.max(0,(cy - rect.top) * scaleY)) };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    const p = getPos(e);
    if (strokesRef.current.length >= MAX_STROKES || pointCount.current >= MAX_BOARD_POINTS) {
      setStatus("The board is full. Export it and clear the canvas to keep drawing.");
      return;
    }
    const stroke: Stroke = { points: [p], color, size, eraser };
    drawingRef.current = stroke;
  };

  const moveDraw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawingRef.current) return;
    const p = getPos(e);
    if (drawingRef.current.points.length >= Math.min(MAX_STROKE_POINTS, MAX_BOARD_POINTS - pointCount.current)) return;
    drawingRef.current.points.push(p);
    // live draw
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const s = drawingRef.current;
    ctx.strokeStyle = s.eraser ? "#ffffff" : s.color;
    ctx.lineWidth = s.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const pts = s.points;
    ctx.beginPath();
    ctx.moveTo(pts[pts.length - 2].x, pts[pts.length - 2].y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!drawingRef.current) return;
    const stroke = drawingRef.current;
    drawingRef.current = null;
    if (appendStroke(stroke)) send({ type:"stroke", stroke });
    else setStrokes([...strokesRef.current]);
  };

  function replaceBoard(next: Stroke[]) {
    strokesRef.current = next;
    pointCount.current = next.reduce((sum, s) => sum + s.points.length, 0);
    setStrokes(next);
  }

  function appendStroke(stroke: Stroke) {
    if (strokesRef.current.length >= MAX_STROKES || pointCount.current + stroke.points.length > MAX_BOARD_POINTS) return false;
    strokesRef.current = [...strokesRef.current, stroke];
    pointCount.current += stroke.points.length;
    setStrokes(strokesRef.current);
    return true;
  }

  function disconnect(message: string) {
    dispose();
    setBusy(false); setPeerId(""); setCopied(false); setStatus(message);
  }

  function send(payload: unknown) {
    const conn = sessionRef.current?.conn;
    if (!conn?.open) return;
    try { conn.send(payload); } catch { disconnect("Connection lost. Your drawing is still on this device."); }
  }

  function clearCanvas() {
    drawingRef.current = null;
    replaceBoard([]);
    send({type:"clear"});
  }

  async function start(host: boolean) {
    if (sessionRef.current || (!host && !targetId.trim())) return;
    const session: Session = {};
    sessionRef.current = session;
    const current = () => sessionRef.current === session;
    const fail = (error: unknown) => {
      if (current()) disconnect(error instanceof Error ? error.message : "The room connection closed.");
    };
    setBusy(true);
    setStatus(host ? "Creating room…" : "Connecting…");
    try {
      const { Peer } = await import("peerjs");
      if (!current()) return;
      const peer = new Peer();
      session.peer = peer;
      peer.on("error", fail);
      function connect(conn: DataConnection) {
        if (!current() || session.conn) { conn.on("open", () => conn.close()); return; }
        session.conn = conn;
        conn.on("error", fail);
        conn.on("close", () => fail(new Error("Peer disconnected. Your drawing is still on this device.")));
        conn.on("open", () => {
          if (!current()) return;
          setStatus(host ? "Peer connected." : "Connected.");
          if (host) send({type:"state",strokes:strokesRef.current});
        });
        conn.on("data", raw => {
          if (!current()) return;
          try {
            const message = readBoardMessage(raw);
            if (message.type === "stroke") {
              if (!appendStroke(message.stroke)) throw new Error("The shared board has reached its size limit.");
            } else if (message.type === "clear") { drawingRef.current = null; replaceBoard([]); }
            else {
              if (host) throw new Error("Unexpected replacement board from a guest.");
              drawingRef.current = null;
              replaceBoard(message.strokes);
            }
          } catch (error) { fail(error); }
        });
      }
      if (host) peer.on("connection", connect);
      peer.on("open", id => {
        if (!current()) return;
        if (host) { setPeerId(id); setStatus("Waiting for a peer. Share the room code."); }
        else {
          try { connect(peer.connect(targetId.trim(), {reliable:true})); } catch (error) { fail(error); }
        }
      });
    } catch (error) { fail(error); }
  }

  async function handleCopy() {
    try { await navigator.clipboard.writeText(peerId); setCopied(true); }
    catch { setStatus("Select and copy the room code manually."); }
  }

  function exportPng() {
    canvasRef.current?.toBlob(blob => { if (blob) downloadBlob(blob,"whiteboard.png"); });
  }

  function handleReset() {
    disconnect("Idle");
    setTargetId(""); drawingRef.current = null; replaceBoard([]);
  }

  return (
    <ToolPageLayout toolId="whiteboard" toolName="Collaborative Whiteboard" description="A shared drawing canvas: open a link, draw together, no sign-up.">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <button onClick={() => { setEraser(false); }} className={`rounded px-2 py-1 text-xs border border-border ${!eraser ? "bg-primary text-primary-foreground" : "hover:bg-surface-subtle"}`}><PenTool className="h-3.5 w-3.5 inline" /> Pen</button>
          <button onClick={() => setEraser(true)} className={`rounded px-2 py-1 text-xs border border-border ${eraser ? "bg-primary text-primary-foreground" : "hover:bg-surface-subtle"}`}><Eraser className="h-3.5 w-3.5 inline" /> Eraser</button>
          <input aria-label="Pen color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-10 rounded border border-border" />
          <input aria-label="Pen width" type="range" min={1} max={20} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-24" />
          <button onClick={clearCanvas} className="rounded px-2 py-1 text-xs border border-border hover:bg-surface-subtle"><Trash2 className="h-3.5 w-3.5 inline" /> Clear</button>
          <button onClick={exportPng} className="rounded px-2 py-1 text-xs border border-border hover:bg-surface-subtle"><Download className="h-3.5 w-3.5 inline" /> Export PNG</button>
        </div>

        <canvas
          ref={canvasRef}
          width={800}
          height={500}
          className="w-full border border-border rounded-xl bg-white touch-none"
          onMouseDown={startDraw}
          onMouseMove={moveDraw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={moveDraw}
          onTouchEnd={endDraw}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button disabled={busy} onClick={() => void start(true)} className="rounded-lg bg-action-primary px-3 py-1.5 text-xs font-semibold text-action-primary-text hover:opacity-90">Host Room</button>
          <input disabled={busy} value={targetId} onChange={(e) => setTargetId(e.target.value)} aria-label="Host code" placeholder="Host code" className="rounded-lg border border-border bg-surface-base px-3 py-1.5 text-xs font-mono min-w-0 flex-1" />
          <button disabled={busy || !targetId.trim()} onClick={() => void start(false)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-subtle">Join</button>
        </div>
        {peerId && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span>Room code:</span>
            <code className="rounded bg-muted/20 px-2 py-1 font-mono">{peerId}</code>
            <button aria-label="Copy room code" onClick={handleCopy} className="rounded border border-border p-1">{copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}</button>
          </div>
        )}
        <p role="status" className="text-xs text-muted-foreground">Status: {status}</p>

        <button onClick={handleReset} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
          <RefreshCw className="h-3 w-3" /> Reset
        </button>
      </div>
    </ToolPageLayout>
  );
}
