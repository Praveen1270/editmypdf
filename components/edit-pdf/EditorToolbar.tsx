"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Type,
  TextCursorInput,
  Eraser,
  Image as ImageIcon,
  PenLine,
  Highlighter,
  Pencil,
  MousePointer2,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Download,
  Loader2,
  Search,
  RotateCw,
  FilePlus2,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  FileText,
  PanelLeft,
  Trash2,
  LayoutGrid,
  Square,
  Circle,
  Minus,
  ArrowUpRight,
  Link2,
  CheckSquare,
  CircleDot,
  Underline as UnderlineIcon,
  Strikethrough,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Copy,
  Check,
  X,
  FolderOpen,
} from "lucide-react";
import type { EditorToolId, ExistingFormField, FormFill, Overlay } from "@/lib/pdf/edit-pdf/types";
import type { InlineTextValue } from "./TextBlockOverlay";

export const TOOL_HINTS: Record<EditorToolId, string> = {
  select: "Click any text or object to select, move, or edit it.",
  text: "Select text or an object to change it",
  addText: "Click anywhere on a page to place a new text box.",
  image: "Choose an image, then drag or resize it on any page.",
  sign: "Create or pick your signature, then click a page to place it.",
  whiteout: "Drag a rectangle over content to cover it cleanly.",
  highlight: "Drag across text on the page to highlight it.",
  underline: "Drag across text on the page to underline it.",
  strike: "Drag across text on the page to strike through it.",
  draw: "Drag freely on any page to draw with your pen.",
  rect: "Drag on a page to draw a rectangle.",
  ellipse: "Drag on a page to draw a circle or ellipse.",
  line: "Drag on a page to draw a straight line.",
  arrow: "Drag on a page to draw an arrow.",
  link: "Drag a rectangle over the region you want to link.",
  formText: "Click or drag on a page to place a fillable text field.",
  formCheck: "Click or drag on a page to place a checkbox.",
  formRadio: "Click or drag on a page to place a radio button.",
};

interface EditorToolbarProps {
  tool: EditorToolId;
  onTool: (t: EditorToolId) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoomPct: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitWidth: () => void;
  editCount: number;
  busy: boolean;
  busyLabel?: string;
  onDownload: () => void;
  onFindReplace?: () => void;
  onDeletePage: () => void;
  onRotatePage: () => void;
  onInsertBlank: () => void;
  onNewImage?: () => void;
  onNewSignature?: () => void;
  currentPageNum: number;
  totalPages: number;
  fileName?: string;
  onPreviousPage?: () => void;
  onNextPage?: () => void;
  showThumbnails?: boolean;
  onToggleThumbnails?: () => void;
  onOpenPdf?: () => void;
}

export function EditorToolbar(p: EditorToolbarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  return (
    <header
      className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-surface px-2.5 sm:px-3.5"
      aria-label="PDF editor controls"
    >
      {/* Left: Page rail toggle + file pill */}
      <div className="flex min-w-0 items-center gap-1.5">
        {p.onOpenPdf && (
          <button
            type="button"
            onClick={p.onOpenPdf}
            aria-label="Open another PDF"
            title="Open another PDF"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2 text-xs font-semibold text-primary hover:bg-accent"
          >
            <FolderOpen className="h-4 w-4" />
            <span className="hidden sm:inline">Open PDF</span>
          </button>
        )}
        {p.onToggleThumbnails && (
          <button
            type="button"
            onClick={p.onToggleThumbnails}
            aria-label={p.showThumbnails ? "Hide page thumbnails" : "Show page thumbnails"}
            title={p.showThumbnails ? "Hide pages" : "Show pages"}
            aria-pressed={p.showThumbnails}
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-muted-foreground transition hover:bg-surface-subtle hover:text-foreground ${
              p.showThumbnails ? "border-border bg-surface-subtle/60 text-foreground" : "border-transparent"
            }`}
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        )}

        <div
          className="inline-flex min-w-0 max-w-[140px] sm:max-w-[230px] items-center gap-1.5 rounded-lg border border-border bg-surface-subtle/50 px-2.5 py-1 text-xs font-medium text-foreground"
          title={p.fileName || "Document.pdf"}
        >
          <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate">{p.fileName || "Document.pdf"}</span>
        </div>
      </div>

      {/* Center: Compact page counter */}
      <div className="hidden xs:flex sm:flex items-center gap-1 rounded-lg px-1 py-0.5 text-xs font-medium text-muted-foreground">
        <button
          type="button"
          onClick={p.onPreviousPage}
          disabled={p.currentPageNum <= 1}
          aria-label="Previous page"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md transition hover:bg-surface-subtle hover:text-foreground disabled:opacity-35"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[44px] text-center font-mono text-[11px] tabular-nums text-foreground">
          {p.currentPageNum} / {p.totalPages}
        </span>
        <button
          type="button"
          onClick={p.onNextPage}
          disabled={p.currentPageNum >= p.totalPages}
          aria-label="Next page"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md transition hover:bg-surface-subtle hover:text-foreground disabled:opacity-35"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Right: Undo, Redo, Find, More, Download */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={p.onUndo}
          disabled={!p.canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-subtle hover:text-foreground disabled:opacity-35"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={p.onRedo}
          disabled={!p.canRedo}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-subtle hover:text-foreground disabled:opacity-35"
        >
          <Redo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={p.onFindReplace}
          title="Find & Replace (Ctrl+F)"
          aria-label="Find and replace"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-subtle hover:text-foreground"
        >
          <Search className="h-4 w-4" />
        </button>

        {/* Overflow menu */}
        <div className="relative" ref={moreRef}>
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-label="More editor actions"
            aria-expanded={moreOpen}
            title="Page & document actions"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-subtle hover:text-foreground"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {moreOpen && (
            <div
              role="menu"
              className="absolute right-0 top-10 z-50 w-52 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  p.onFitWidth();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-foreground transition hover:bg-surface-subtle"
              >
                <Maximize2 className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Fit to width ({p.zoomPct}%)</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  p.onRotatePage();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-foreground transition hover:bg-surface-subtle"
              >
                <RotateCw className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Rotate current page 90°</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  p.onInsertBlank();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-foreground transition hover:bg-surface-subtle"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Add blank page after</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  p.onDeletePage();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-destructive transition hover:bg-destructive/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete current page</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={p.busy}
          onClick={p.onDownload}
          className="ml-0.5 inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-xs transition hover:brightness-95 disabled:opacity-50"
        >
          {p.busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          <span>{p.busy ? "Saving…" : "Download"}</span>
          {p.editCount > 0 && !p.busy && (
            <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary-foreground/20 px-1 text-[10px] font-bold">
              {p.editCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}

/* ==================== Contextual Sub-bar ==================== */

interface EditorContextBarProps {
  tool: EditorToolId;
  onTool: (t: EditorToolId) => void;
  inlineValue: InlineTextValue | null;
  onPatchInline?: (patch: Partial<InlineTextValue>) => void;
  onCloseInline?: () => void;
  onDeleteInline?: () => void;
  onDuplicateInline?: () => void;
  selectedOverlay: Overlay | null;
  onClearSelected: () => void;
  onPatchSelected: (patch: Partial<Overlay>) => void;
  onCommitSelected: () => void;
  onDeleteSelected: () => void;
  onEditTextOverlay?: (ovId: string) => void;
  strokeHex: string;
  setStrokeHex: (v: string) => void;
  fillHex: string | null;
  setFillHex: (v: string | null) => void;
  strokeW: number;
  setStrokeW: (v: number) => void;
  annotHex: string;
  setAnnotHex: (v: string) => void;
  whiteoutHex: string;
  setWhiteoutHex: (v: string) => void;
  existingFields: ExistingFormField[];
  fills: FormFill[];
  setFillValue: (name: string, value: string) => void;
}

const QUICK_COLORS = ["#111827", "#c96442", "#2563eb", "#16a34a", "#eab308", "#ffffff"];

export function EditorContextBar(p: EditorContextBarProps) {
  const [fieldsOpen, setFieldsOpen] = useState(false);

  const isInlineText = !!p.inlineValue;
  const isTextOverlay =
    !isInlineText && (p.selectedOverlay?.kind === "text" || p.selectedOverlay?.kind === "edit");

  const activeText = isInlineText
    ? p.inlineValue
    : isTextOverlay
      ? (p.selectedOverlay as Extract<Overlay, { kind: "text" | "edit" }>)
      : null;

  const patchText = (patch: Partial<InlineTextValue>) => {
    if (isInlineText) {
      p.onPatchInline?.(patch);
    } else if (isTextOverlay) {
      p.onPatchSelected(patch as Partial<Overlay>);
      p.onCommitSelected();
    }
  };

  return (
    <div className="relative flex min-h-[40px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle/50 px-3 py-1.5 text-xs">
      {/* Left / Main contextual strip */}
      {activeText ? (
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="mr-1 text-[11px] font-medium text-muted-foreground">Text formatting</span>

          <select
            aria-label="Font family"
            value={activeText.fontId || "Arimo"}
            onChange={(e) => patchText({ fontId: e.target.value })}
            className="h-7 rounded-md border border-border bg-surface px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            {activeText.fontId &&
              !["Arimo", "Tinos", "Cousine", "std-Helvetica", "std-Times-Roman", "std-Courier"].includes(
                activeText.fontId
              ) && <option value={activeText.fontId}>Document font</option>}
            <option value="Arimo">Sans (Arimo)</option>
            <option value="Tinos">Serif (Tinos)</option>
            <option value="Cousine">Mono (Cousine)</option>
            <option value="std-Helvetica">Helvetica</option>
            <option value="std-Times-Roman">Times Roman</option>
            <option value="std-Courier">Courier</option>
          </select>

          <div className="inline-flex h-7 items-center overflow-hidden rounded-md border border-border bg-surface">
            <button
              type="button"
              onClick={() => patchText({ fontSize: Math.max(6, Math.round((activeText.fontSize || 12) - 1)) })}
              aria-label="Decrease font size"
              className="px-2 py-1 text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
            >
              -
            </button>
            <span className="min-w-[26px] text-center font-mono text-[11px] font-medium text-foreground">
              {Math.round(activeText.fontSize || 12)}
            </span>
            <button
              type="button"
              onClick={() => patchText({ fontSize: Math.min(144, Math.round((activeText.fontSize || 12) + 1)) })}
              aria-label="Increase font size"
              className="px-2 py-1 text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
            >
              +
            </button>
          </div>

          <div className="inline-flex items-center gap-0.5 rounded-md border border-border bg-surface p-0.5">
            <button
              type="button"
              aria-pressed={activeText.bold}
              onClick={() => patchText({ bold: !activeText.bold })}
              title="Bold"
              className={`inline-flex h-6 w-6 items-center justify-center rounded text-xs transition ${
                activeText.bold ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-pressed={activeText.italic}
              onClick={() => patchText({ italic: !activeText.italic })}
              title="Italic"
              className={`inline-flex h-6 w-6 items-center justify-center rounded text-xs transition ${
                activeText.italic ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-pressed={activeText.underline}
              onClick={() => patchText({ underline: !activeText.underline })}
              title="Underline"
              className={`inline-flex h-6 w-6 items-center justify-center rounded text-xs transition ${
                activeText.underline ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <UnderlineIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface px-1.5" title="Text color">
            <input
              type="color"
              value={activeText.colorHex || "#000000"}
              onChange={(e) => patchText({ colorHex: e.target.value })}
              className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </label>

          <div className="hidden md:inline-flex items-center gap-0.5 rounded-md border border-border bg-surface p-0.5">
            {(
              [
                ["left", AlignLeft],
                ["center", AlignCenter],
                ["right", AlignRight],
              ] as const
            ).map(([al, Icon]) => (
              <button
                key={al}
                type="button"
                aria-pressed={activeText.align === al}
                onClick={() => patchText({ align: al })}
                title={`Align ${al}`}
                className={`inline-flex h-6 w-6 items-center justify-center rounded transition ${
                  activeText.align === al ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          {!isInlineText && p.selectedOverlay?.kind === "text" && (
            <input
              type="text"
              value={(p.selectedOverlay as Extract<Overlay, { kind: "text" }>).text}
              onChange={(e) => p.onPatchSelected({ text: e.target.value } as Partial<Overlay>)}
              onBlur={p.onCommitSelected}
              aria-label="Selected text content"
              className="h-7 w-40 rounded-md border border-border bg-surface px-2 text-xs text-foreground"
            />
          )}

          {!isInlineText && p.selectedOverlay?.kind === "edit" && p.onEditTextOverlay && (
            <button
              type="button"
              onClick={() => p.onEditTextOverlay?.(p.selectedOverlay!.id)}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-surface px-2 text-[11px] font-medium text-foreground hover:bg-surface-subtle"
            >
              <TextCursorInput className="h-3 w-3" />
              <span>Edit in place</span>
            </button>
          )}

          {isInlineText && p.onDuplicateInline && (
            <button
              type="button"
              onClick={p.onDuplicateInline}
              title="Duplicate"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface text-muted-foreground hover:text-foreground"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => (isInlineText ? p.onDeleteInline?.() : p.onDeleteSelected())}
            title="Delete"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => (isInlineText ? p.onCloseInline?.() : p.onClearSelected())}
            className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground"
          >
            <Check className="h-3 w-3" />
            <span>Done</span>
          </button>
        </div>
      ) : p.selectedOverlay ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium capitalize text-foreground">{p.selectedOverlay.kind} selected</span>

          {("strokeHex" in p.selectedOverlay ||
            "colorHex" in p.selectedOverlay) && (
            <label className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface px-2">
              <span className="text-[11px] text-muted-foreground">Color</span>
              <input
                type="color"
                value={
                  ("strokeHex" in p.selectedOverlay
                    ? p.selectedOverlay.strokeHex
                    : "colorHex" in p.selectedOverlay
                      ? p.selectedOverlay.colorHex
                      : "#000000") || "#000000"
                }
                onChange={(e) => {
                  const key = "strokeHex" in p.selectedOverlay! ? "strokeHex" : "colorHex";
                  p.onPatchSelected({ [key]: e.target.value } as Partial<Overlay>);
                  p.onCommitSelected();
                }}
                className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
          )}

          {"strokeW" in p.selectedOverlay && (
            <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-surface px-2">
              <span className="text-[11px] text-muted-foreground">Width</span>
              <input
                type="number"
                min={1}
                max={16}
                value={p.selectedOverlay.strokeW ?? 2}
                onChange={(e) => {
                  p.onPatchSelected({ strokeW: Math.max(1, Number(e.target.value) || 2) } as Partial<Overlay>);
                  p.onCommitSelected();
                }}
                className="w-10 bg-transparent text-xs font-medium text-foreground focus:outline-none"
              />
            </label>
          )}

          {p.selectedOverlay.kind === "form" && (
            <>
              <input
                type="text"
                value={p.selectedOverlay.name}
                onChange={(e) => p.onPatchSelected({ name: e.target.value } as Partial<Overlay>)}
                onBlur={p.onCommitSelected}
                placeholder="Field name"
                className="h-7 w-28 rounded-md border border-border bg-surface px-2 text-xs"
              />
              {p.selectedOverlay.fieldType === "text" && (
                <input
                  type="text"
                  value={p.selectedOverlay.value}
                  onChange={(e) => p.onPatchSelected({ value: e.target.value } as Partial<Overlay>)}
                  onBlur={p.onCommitSelected}
                  placeholder="Default value"
                  className="h-7 w-28 rounded-md border border-border bg-surface px-2 text-xs"
                />
              )}
            </>
          )}

          <button
            type="button"
            onClick={p.onDeleteSelected}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-surface px-2 text-[11px] font-medium text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>

          <button
            type="button"
            onClick={p.onClearSelected}
            className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground"
          >
            <Check className="h-3 w-3" />
            <span>Done</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-muted-foreground">{TOOL_HINTS[p.tool] || TOOL_HINTS.text}</span>

          {(p.tool === "draw" || p.tool === "rect" || p.tool === "ellipse" || p.tool === "line" || p.tool === "arrow") && (
            <div className="inline-flex items-center gap-1.5 pl-1">
              {QUICK_COLORS.slice(0, 5).map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => p.setStrokeHex(hex)}
                  aria-label={`Color ${hex}`}
                  style={{ backgroundColor: hex }}
                  className={`h-4 w-4 rounded-full border transition ${
                    p.strokeHex.toLowerCase() === hex.toLowerCase()
                      ? "scale-110 border-foreground ring-2 ring-primary/30"
                      : "border-border"
                  }`}
                />
              ))}
              <select
                aria-label="Stroke width"
                value={p.strokeW}
                onChange={(e) => p.setStrokeW(Number(e.target.value) || 2)}
                className="h-6 rounded border border-border bg-surface px-1.5 text-[11px] text-foreground"
              >
                {[1, 2, 3, 5, 8].map((w) => (
                  <option key={w} value={w}>{w}px</option>
                ))}
              </select>
            </div>
          )}

          {(p.tool === "highlight" || p.tool === "underline" || p.tool === "strike") && (
            <div className="inline-flex items-center gap-1.5 pl-1">
              {["#fde047", "#86efac", "#93c5fd", "#fda4af", "#c96442"].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => p.setAnnotHex(hex)}
                  aria-label={`Annotation color ${hex}`}
                  style={{ backgroundColor: hex }}
                  className={`h-4 w-4 rounded-full border transition ${
                    p.annotHex.toLowerCase() === hex.toLowerCase()
                      ? "scale-110 border-foreground ring-2 ring-primary/30"
                      : "border-border"
                  }`}
                />
              ))}
            </div>
          )}

          {p.tool === "whiteout" && (
            <label className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span>Cover color</span>
              <input
                type="color"
                value={p.whiteoutHex}
                onChange={(e) => p.setWhiteoutHex(e.target.value)}
                className="h-5 w-6 cursor-pointer rounded border border-border bg-surface p-0"
              />
            </label>
          )}

          {p.tool !== "text" && p.tool !== "select" && (
            <button
              type="button"
              onClick={() => p.onTool("text")}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-border bg-surface px-2 text-[11px] font-medium text-foreground hover:bg-surface-subtle"
            >
              <X className="h-3 w-3" />
              <span>Done</span>
            </button>
          )}
        </div>
      )}

      {/* Right: Optional AcroForm fields pill if the PDF has interactive form fields */}
      {p.existingFields.length > 0 && (
        <div className="relative ml-auto">
          <button
            type="button"
            onClick={() => setFieldsOpen((v) => !v)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-[11px] font-semibold text-foreground transition hover:border-primary/40"
          >
            <CheckSquare className="h-3.5 w-3.5 text-primary" />
            <span>Form fields ({p.existingFields.length})</span>
          </button>

          {fieldsOpen && (
            <div className="absolute right-0 top-9 z-50 w-72 rounded-xl border border-border bg-surface p-3 shadow-xl">
              <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                <span className="text-xs font-semibold text-foreground">Fill existing PDF form fields</span>
                <button
                  type="button"
                  onClick={() => setFieldsOpen(false)}
                  className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                {p.existingFields.map((field) => {
                  const val = p.fills.find((f) => f.name === field.name)?.value ?? field.value ?? "";
                  const isCheck = field.type === "PDFCheckBox";
                  return (
                    <div key={field.name} className="space-y-1">
                      <label className="block truncate text-[11px] font-medium text-muted-foreground">
                        {field.name}
                      </label>
                      {isCheck ? (
                        <label className="inline-flex items-center gap-2 text-xs text-foreground">
                          <input
                            type="checkbox"
                            checked={val === "true"}
                            onChange={(e) => p.setFillValue(field.name, e.target.checked ? "true" : "false")}
                            className="rounded border-border accent-primary"
                          />
                          <span>Checked</span>
                        </label>
                      ) : (
                        <input
                          type="text"
                          value={val}
                          placeholder={field.type === "PDFRadioGroup" ? "Option name…" : "Type value…"}
                          onChange={(e) => p.setFillValue(field.name, e.target.value)}
                          className="h-7 w-full rounded-md border border-border bg-surface px-2 text-xs text-foreground"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ==================== Floating Bottom Dock & Zoom Pill ==================== */

interface EditorFloatingDockProps {
  tool: EditorToolId;
  onTool: (t: EditorToolId) => void;
  onNewImage: () => void;
  onNewSignature: () => void;
  zoomPct: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitWidth: () => void;
}

const DRAW_ITEMS: { id: EditorToolId; label: string; icon: typeof Pencil }[] = [
  { id: "draw", label: "Freehand Pen", icon: Pencil },
  { id: "highlight", label: "Highlight Text", icon: Highlighter },
  { id: "underline", label: "Underline Text", icon: UnderlineIcon },
  { id: "strike", label: "Strikethrough", icon: Strikethrough },
  { id: "whiteout", label: "Whiteout / Cover", icon: Eraser },
];

const INSERT_ITEMS: { id: EditorToolId; label: string; icon: typeof Square }[] = [
  { id: "image", label: "Image", icon: ImageIcon },
  { id: "rect", label: "Rectangle", icon: Square },
  { id: "ellipse", label: "Circle / Ellipse", icon: Circle },
  { id: "line", label: "Line", icon: Minus },
  { id: "arrow", label: "Arrow", icon: ArrowUpRight },
  { id: "link", label: "Link", icon: Link2 },
  { id: "formText", label: "Text Field", icon: TextCursorInput },
  { id: "formCheck", label: "Checkbox", icon: CheckSquare },
  { id: "formRadio", label: "Radio Button", icon: CircleDot },
];

export function EditorFloatingDock(p: EditorFloatingDockProps) {
  const [openMenu, setOpenMenu] = useState<"draw" | "insert" | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const isEditActive = p.tool === "text" || p.tool === "select";
  const isTextAddActive = p.tool === "addText";
  const isSignActive = p.tool === "sign";
  const isDrawActive = DRAW_ITEMS.some((i) => i.id === p.tool);
  const isInsertActive = INSERT_ITEMS.some((i) => i.id === p.tool);

  return (
    <>
      {/* Bottom-center floating 5-tab pill dock */}
      <div
        ref={dockRef}
        className="pointer-events-none absolute inset-x-0 bottom-3.5 z-30 flex justify-center px-3"
      >
        <div className="pointer-events-auto relative flex items-center gap-0.5 rounded-2xl border border-border bg-popover p-1.5 shadow-lg backdrop-blur-md">
          {/* Draw popover */}
          {openMenu === "draw" && (
            <div className="absolute bottom-[calc(100%+10px)] left-1/2 w-52 -translate-x-1/2 rounded-xl border border-border bg-surface p-1.5 shadow-xl">
              {DRAW_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = p.tool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      p.onTool(item.id);
                      setOpenMenu(null);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-surface-subtle"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Insert popover */}
          {openMenu === "insert" && (
            <div className="absolute bottom-[calc(100%+10px)] right-0 w-52 rounded-xl border border-border bg-surface p-1.5 shadow-xl">
              {INSERT_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = p.tool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      p.onTool(item.id);
                      setOpenMenu(null);
                      if (item.id === "image") {
                        p.onNewImage();
                      }
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-surface-subtle"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              p.onTool("text");
            }}
            aria-pressed={isEditActive}
            className={`flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
              isEditActive
                ? "bg-surface-subtle text-primary font-semibold shadow-2xs"
                : "text-muted-foreground hover:bg-surface-subtle/60 hover:text-foreground"
            }`}
          >
            <MousePointer2 className="h-4 w-4" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              p.onTool("addText");
            }}
            aria-pressed={isTextAddActive}
            className={`flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
              isTextAddActive
                ? "bg-surface-subtle text-primary font-semibold shadow-2xs"
                : "text-muted-foreground hover:bg-surface-subtle/60 hover:text-foreground"
            }`}
          >
            <Type className="h-4 w-4" />
            <span>Text</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              p.onTool("sign");
              p.onNewSignature();
            }}
            aria-pressed={isSignActive}
            className={`flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
              isSignActive
                ? "bg-surface-subtle text-primary font-semibold shadow-2xs"
                : "text-muted-foreground hover:bg-surface-subtle/60 hover:text-foreground"
            }`}
          >
            <PenLine className="h-4 w-4" />
            <span>Sign</span>
          </button>

          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === "draw" ? null : "draw"))}
            aria-expanded={openMenu === "draw"}
            className={`flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
              isDrawActive || openMenu === "draw"
                ? "bg-surface-subtle text-primary font-semibold shadow-2xs"
                : "text-muted-foreground hover:bg-surface-subtle/60 hover:text-foreground"
            }`}
          >
            <Pencil className="h-4 w-4" />
            <span>Draw</span>
          </button>

          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === "insert" ? null : "insert"))}
            aria-expanded={openMenu === "insert"}
            className={`flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
              isInsertActive || openMenu === "insert"
                ? "bg-surface-subtle text-primary font-semibold shadow-2xs"
                : "text-muted-foreground hover:bg-surface-subtle/60 hover:text-foreground"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Insert</span>
          </button>
        </div>
      </div>

      {/* Bottom-right floating zoom pill */}
      <div className="pointer-events-auto absolute bottom-3.5 right-3.5 z-30 hidden sm:flex items-center gap-0.5 rounded-xl border border-border bg-popover p-1 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={p.onZoomOut}
          aria-label="Zoom out"
          title="Zoom out"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-subtle hover:text-foreground"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={p.onFitWidth}
          title="Fit width"
          className="min-w-[46px] rounded-lg px-1.5 py-1 text-center font-mono text-[11px] font-medium tabular-nums text-foreground transition hover:bg-surface-subtle"
        >
          {p.zoomPct}%
        </button>
        <button
          type="button"
          onClick={p.onZoomIn}
          aria-label="Zoom in"
          title="Zoom in"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-subtle hover:text-foreground"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
      </div>
    </>
  );
}
