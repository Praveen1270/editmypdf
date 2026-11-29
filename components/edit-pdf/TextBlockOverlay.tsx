"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Trash2,
  Copy,
  Move,
  Link as LinkIcon,
  Check,
  TriangleAlert,
} from "lucide-react";
import type { TextBlock } from "@/lib/pdf/edit-pdf/types";
import { editorFontFamily } from "@/lib/pdf/edit-pdf/font-matching";

export interface InlineTextValue {
  text: string;
  fontId: string;
  fontSize: number;
  colorHex: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: "left" | "center" | "right";
}

interface InlineEditorProps {
  block: TextBlock;
  value: InlineTextValue;
  onPatch: (patch: Partial<InlineTextValue>) => void;
  onDelete: () => void;
  onDuplicate?: () => void;
  onLink?: () => void;
  onClose: () => void;
  /** CSS px geometry inside the page container. */
  geometry: { left: number; top: number; width: number; minHeight: number };
  /** CSS px per PDF point. */
  scale: number;
  /** Background sampled from the page (covers original text while editing). */
  bgHex: string;
  fallbackNotice: boolean;
  toPdfDelta: (dxPx: number, dyPx: number) => { dx: number; dy: number };
  onMove: (dxPdf: number, dyPdf: number) => void;
  onResizeWidth: (dWrapPdf: number) => void;
}

export function InlineTextEditor(props: InlineEditorProps) {
  const { block, value, geometry, scale } = props;
  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const resizeRef = useRef<{ x: number; startW: number } | null>(null);

  useEffect(() => {
    const el = areaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.max(geometry.minHeight, el.scrollHeight)}px`;
      el.focus({ preventScroll: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.text, value.fontSize, value.fontId, value.bold, value.italic, geometry.width]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        props.onClose();
      } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        props.onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [props.onClose]);

  const fontFamily = fontFamilyForValue(block, value);

  return (
    <div
      className="absolute z-30"
      style={{ left: geometry.left, top: geometry.top, width: Math.max(40, geometry.width) }}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {/* Compact floating action strip (formatting lives in top EditorContextBar) */}
      <div
        className={`absolute ${
          geometry.top < 42 ? "top-[calc(100%+6px)]" : "-top-9"
        } right-0 z-40 flex items-center divide-x divide-border rounded-lg border border-border bg-surface shadow-md text-foreground`}
        role="toolbar"
        aria-label="Text block actions"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {props.onLink && (
          <button
            type="button"
            title="Add link"
            aria-label="Add link"
            onClick={props.onLink}
            className="flex h-7 w-7 items-center justify-center text-foreground hover:bg-surface-subtle transition"
          >
            <LinkIcon className="h-3.5 w-3.5" />
          </button>
        )}

        {/* Move handle */}
        <span
          className="flex h-7 w-7 shrink-0 cursor-grab touch-none items-center justify-center text-foreground hover:bg-surface-subtle active:cursor-grabbing"
          title="Drag to move text"
          onPointerDown={(e) => {
            e.stopPropagation();
            try {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            } catch {
              /* ignore */
            }
            dragRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const s = dragRef.current;
            if (!s) return;
            e.stopPropagation();
            const d = props.toPdfDelta(e.clientX - s.x, e.clientY - s.y);
            dragRef.current = { x: e.clientX, y: e.clientY };
            props.onMove(d.dx, d.dy);
          }}
          onPointerUp={(e) => {
            dragRef.current = null;
            try {
              if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
              }
            } catch {
              /* ignore */
            }
          }}
          onPointerCancel={() => { dragRef.current = null; }}
        >
          <Move className="h-3.5 w-3.5 pointer-events-none" />
        </span>

        {props.onDuplicate && (
          <button
            type="button"
            title="Duplicate line"
            aria-label="Duplicate line"
            onClick={props.onDuplicate}
            className="flex h-7 w-7 items-center justify-center text-foreground hover:bg-surface-subtle transition"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          title="Delete line"
          aria-label="Delete line"
          onClick={props.onDelete}
          className="flex h-7 w-7 items-center justify-center text-foreground hover:bg-destructive/10 hover:text-destructive transition"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title="Done editing"
          aria-label="Done editing"
          onClick={props.onClose}
          className="flex h-7 w-7 items-center justify-center text-primary hover:bg-primary/10 transition"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
      </div>

      {props.fallbackNotice && (
        <div className="pointer-events-none absolute -bottom-7 left-0 z-40 flex items-center gap-1 rounded bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-medium text-white shadow">
          <TriangleAlert className="h-3 w-3" />
          <span>Some characters are missing from this font and use a fallback.</span>
        </div>
      )}

      {/* Inline editable textarea preserving exact font style */}
      <textarea
        ref={areaRef}
        value={value.text}
        onChange={(e) => props.onPatch({ text: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            props.onClose();
          }
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        rows={1}
        spellCheck={false}
        aria-label={`Edit text: ${block.text.slice(0, 60)}`}
        style={{
          fontFamily,
          fontSize: `${value.fontSize * scale}px`,
          lineHeight: `${Math.max(geometry.minHeight, value.fontSize * scale * 1.15)}px`,
          color: value.colorHex,
          fontWeight: value.bold ? 700 : 400,
          fontStyle: value.italic ? "italic" : "normal",
          textDecoration: value.underline ? "underline" : "none",
          textAlign: value.align,
          background: props.bgHex || "#ffffff",
          width: "100%",
          minHeight: geometry.minHeight,
          resize: "none",
          overflow: "hidden",
          padding: "0 2px",
          margin: 0,
          border: "1.5px solid var(--foreground, #000000)",
          borderRadius: 2,
          outline: "none",
          whiteSpace: "pre",
          wordBreak: "keep-all",
        }}
      />
      {/* Width resize handle */}
      <span
        className="absolute -right-2 top-1/2 z-40 h-8 w-2.5 -translate-y-1/2 cursor-ew-resize touch-none rounded-full border border-border bg-surface shadow-xs"
        title="Drag to change width"
        onPointerDown={(e) => {
          e.stopPropagation();
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          resizeRef.current = { x: e.clientX, startW: geometry.width };
        }}
        onPointerMove={(e) => {
          const s = resizeRef.current;
          if (!s) return;
          const d = props.toPdfDelta(e.clientX - s.x, 0);
          props.onResizeWidth(d.dx);
        }}
        onPointerUp={() => { resizeRef.current = null; }}
      />
    </div>
  );
}

export const fontFamilyForValue = editorFontFamily;
