"use client";

/**
 * EditPdfWorkspace — full Sejda-style visual PDF editor (client only).
 *
 * Layout: thumbnails sidebar (left) + scrollable pages (center) + properties
 * panel (right), top EditorToolbar. All processing in-browser; files never
 * uploaded ("Your file stays on your device").
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ShieldCheck,
  Lock,
  Loader2,
  AlertTriangle,
  Trash2,
  RotateCw,
  FilePlus2,
  Check,
  FileText,
  Type,
} from "lucide-react";
import { getPdfjs } from "@/lib/pdf/pdf-loader";
import { extractPageBlocks } from "@/lib/pdf/edit-pdf/text-extraction";
import { checkGlyphCoverage, sourceFontId } from "@/lib/pdf/edit-pdf/font-matching";
import { exportEditedPdf } from "@/lib/pdf/edit-pdf/save";
import type {
  EditorPage,
  EditorToolId,
  EditorSnapshot,
  ExistingFormField,
  FormFill,
  Overlay,
  TextBlock,
  PdfRect,
  PdfPoint,
  EditTextOverlay,
  AddTextOverlay,
  WhiteoutOverlay,
  PdfExistingImage,
} from "@/lib/pdf/edit-pdf/types";
import { newOverlayId } from "@/lib/pdf/edit-pdf/types";
import { EditorToolbar, EditorContextBar, EditorFloatingDock } from "./EditorToolbar";
import { PageView, type AnnotSubtype } from "./PageView";
import type { InlineTextValue } from "./TextBlockOverlay";
import { SignatureModal, type SavedSignature } from "./SignatureModal";
import { FindReplaceModal } from "./FindReplaceModal";
import { applyFindReplace } from "@/lib/pdf/edit-pdf/find-replace";
import { ResultCard } from "@/components/tools/ResultCard";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";
import { getActiveDocument, loadPersistedActiveDocument, setActiveDocument } from "@/lib/active-document";

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const HISTORY_LIMIT = 60;

type Stage = "upload" | "password" | "loading" | "editor" | "processing" | "done";

interface Toast {
  id: number;
  kind: "error" | "info" | "success";
  text: string;
}

let toastCounter = 0;
let pageKeyCounter = 0;
function newPageKey(src: number | "blank"): string {
  pageKeyCounter += 1;
  return `pg-${src}-${pageKeyCounter}`;
}

export function EditPdfWorkspace(props?: { onStageChange?: (stage: Stage) => void }) {
  const [stage, setStage] = useState<Stage>("upload");

  useEffect(() => {
    props?.onStageChange?.(stage);
  }, [stage, props]);
  const [fileName, setFileName] = useState("");
  const [loadProgress, setLoadProgress] = useState("");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [pages, setPages] = useState<EditorPage[]>([]);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [fills, setFills] = useState<FormFill[]>([]);
  const [blocksBySrc, setBlocksBySrc] = useState<Record<number, TextBlock[]>>({});
  const blocksCacheRef = useRef<Map<number, TextBlock[]>>(new Map());
  const [blocksLoadingSrc, setBlocksLoadingSrc] = useState<Record<number, boolean>>({});
  const [scannedSrcPages, setScannedSrcPages] = useState<Record<number, boolean>>({});
  const [existingFields, setExistingFields] = useState<ExistingFormField[]>([]);

  const [past, setPast] = useState<EditorSnapshot[]>([]);
  const [future, setFuture] = useState<EditorSnapshot[]>([]);

  const [tool, setTool] = useState<EditorToolId>("text");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activePageKey, setActivePageKey] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ pageKey: string; blockId: string } | null>(null);
  const editingRef = useRef<{ pageKey: string; blockId: string } | null>(null);
  const [inlineValue, setInlineValue] = useState<InlineTextValue | null>(null);
  const inlineValueRef = useRef<InlineTextValue | null>(null);
  const inlineInitialRef = useRef<{ value: InlineTextValue; isOriginal: boolean } | null>(null);
  inlineValueRef.current = inlineValue;
  const [inlineBg, setInlineBg] = useState("#ffffff");
  const inlineBgRef = useRef("#ffffff");
  const [fallbackNotice, setFallbackNotice] = useState(false);

  const [autoFit, setAutoFit] = useState(true);
  const [showThumbnails, setShowThumbnails] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const sync = () => setShowThumbnails(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  const exportBusyRef = useRef(false);
  const [zoom, setZoom] = useState<number>(1.0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [processingLabel, setProcessingLabel] = useState("Working…");
  const [doneBytes, setDoneBytes] = useState<Uint8Array | null>(null);
  const [doneName, setDoneName] = useState("");

  const [strokeHex, setStrokeHex] = useState("#1f2937");
  const [fillHex, setFillHex] = useState<string | null>(null);
  const [strokeW, setStrokeW] = useState(2);
  const [annotHex, setAnnotHex] = useState("#ffeb00");
  const [whiteoutHex, setWhiteoutHex] = useState("#ffffff");

  const [signModalOpen, setSignModalOpen] = useState(false);
  const [armedSign, setArmedSign] = useState<SavedSignature | null>(null);
  const [linkDraft, setLinkDraft] = useState<{ pageKey: string; rect: PdfRect } | null>(null);
  const [findReplaceOpen, setFindReplaceOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkDest, setLinkDest] = useState("");

  const pdfBytesRef = useRef<Uint8Array | null>(null);
  const pdfDocRef = useRef<any>(null);
  const handleDownloadRef = useRef<() => void>(() => {});
  const pdfjsRef = useRef<any>(null);
  const pendingPdfRef = useRef<{ bytes: Uint8Array; name: string; size: number } | null>(null);
  const pdfPickerRef = useRef<HTMLInputElement>(null);
  const openingPdfRef = useRef(false);
  const selectedPdfRef = useRef(false);
  const stateRef = useRef<EditorSnapshot>({ pages: [], overlays: [], fills: [] });
  const transientPreRef = useRef<EditorSnapshot | null>(null);
  const transientDirtyRef = useRef(false);
  const canvasByPageRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const imagePickerRef = useRef<HTMLInputElement | null>(null);
  const pendingImagePointRef = useRef<{ pageKey: string; x: number; y: number } | null>(null);
  const pendingReplaceImageRef = useRef<{ pageKey: string; img: PdfExistingImage } | null>(null);
  const [existingImagesBySrc, setExistingImagesBySrc] = useState<Record<number, PdfExistingImage[]>>({});

  stateRef.current = { pages, overlays, fills };

  const pushToast = useCallback((kind: Toast["kind"], text: string) => {
    toastCounter += 1;
    const id = toastCounter;
    setToasts((t) => [...t.slice(-3), { id, kind, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  /* ---------------- history ---------------- */

  const commit = useCallback((mut: (s: EditorSnapshot) => EditorSnapshot, push = true) => {
    const cur = stateRef.current;
    if (push) {
      setPast((p) => [...p.slice(-HISTORY_LIMIT + 1), cur]);
      setFuture([]);
    } else if (transientPreRef.current) {
      transientDirtyRef.current = true;
    }
    const next = mut(cur);
    stateRef.current = next;
    setPages(next.pages);
    setOverlays(next.overlays);
    setFills(next.fills);
  }, []);

  const ensureTransient = useCallback(() => {
    if (!transientPreRef.current) {
      transientPreRef.current = stateRef.current;
      transientDirtyRef.current = false;
    }
  }, []);

  const endTransient = useCallback(() => {
    if (transientPreRef.current && transientDirtyRef.current) {
      const pre = transientPreRef.current;
      setPast((p) => [...p.slice(-HISTORY_LIMIT + 1), pre]);
      setFuture([]);
    }
    transientPreRef.current = null;
    transientDirtyRef.current = false;
  }, []);

  const undo = useCallback(() => {
    endTransient();
    setEditing(null);
    setSelectedId(null);
    setPast((p) => {
      if (p.length === 0) return p;
      const prev = p[p.length - 1];
      const cur = stateRef.current;
      setFuture((f) => [cur, ...f].slice(0, HISTORY_LIMIT));
      stateRef.current = prev;
      setPages(prev.pages);
      setOverlays(prev.overlays);
      setFills(prev.fills);
      return p.slice(0, -1);
    });
  }, [endTransient]);

  const redo = useCallback(() => {
    setEditing(null);
    setSelectedId(null);
    setFuture((f) => {
      if (f.length === 0) return f;
      const [next, ...rest] = f;
      const cur = stateRef.current;
      setPast((p) => [...p.slice(-HISTORY_LIMIT + 1), cur]);
      stateRef.current = next;
      setPages(next.pages);
      setOverlays(next.overlays);
      setFills(next.fills);
      return rest;
    });
  }, []);

  /* ---------------- file loading ---------------- */

  const resetAll = useCallback(() => {
    try {
      void pdfDocRef.current?.destroy?.().catch(() => {});
    } catch {
      /* ignore */
    }
    pdfDocRef.current = null;
    pdfBytesRef.current = null;
    pendingPdfRef.current = null;
    stateRef.current = { pages: [], overlays: [], fills: [] };
    setPages([]);
    setOverlays([]);
    setFills([]);
    setBlocksBySrc({});
    blocksCacheRef.current.clear();
    setBlocksLoadingSrc({});
    setScannedSrcPages({});
    setExistingFields([]);
    setExistingImagesBySrc({});
    canvasByPageRef.current.clear();
    setPast([]);
    setFuture([]);
    setSelectedId(null);
    setEditing(null);
    setInlineValue(null);
    editingRef.current = null;
    inlineValueRef.current = null;
    inlineInitialRef.current = null;
    setFallbackNotice(false);
    setArmedSign(null);
    setSignModalOpen(false);
    setFindReplaceOpen(false);
    setLinkDraft(null);
    pendingImagePointRef.current = null;
    pendingReplaceImageRef.current = null;
    setDoneBytes(null);
    setPassword("");
    setPasswordError(null);
    transientPreRef.current = null;
    transientDirtyRef.current = false;
  }, []);

  const openPdfBytes = useCallback(
    async (readBytes: () => Promise<Uint8Array>, name: string, size: number, pwd?: string) => {
      if (openingPdfRef.current) return;
      openingPdfRef.current = true;
      setStage("loading");
      setLoadProgress("Opening document…");
      setPasswordError(null);
      if (!pwd) setPassword("");
      let bytes: Uint8Array | undefined;
      let loadingTask: ReturnType<Awaited<ReturnType<typeof getPdfjs>>["getDocument"]> | undefined;
      try {
        bytes = await readBytes();
        if (pwd) {
          const { unlockPDF } = await import("@/lib/pdf/security");
          bytes = await unlockPDF(bytes, pwd);
        }
        const pdfjs = await getPdfjs();
        pdfjsRef.current = pdfjs;
        loadingTask = pdfjs.getDocument({
          data: bytes.slice(),
          password: pwd || undefined,
          fontExtraProperties: true,
        } as any);
        const doc = await loadingTask.promise;

        const count: number = doc.numPages;
        setLoadProgress(`Reading ${count} pages…`);
        const nextPages: EditorPage[] = [];
        for (let i = 1; i <= count; i++) {
          const pg = await doc.getPage(i);
          const view: number[] = Array.isArray(pg.view) ? pg.view : [0, 0, 612, 792];
          const w = Math.abs(view[2] - view[0]);
          const h = Math.abs(view[3] - view[1]);
          const rot = ((pg.rotate ?? 0) % 360 + 360) % 360;
          nextPages.push({
            key: newPageKey(i - 1),
            src: { kind: "orig", index: i - 1 },
            rotateDelta: 0,
            width: w,
            height: h,
            srcRotation: rot,
          });
          try {
            await pg.cleanup?.();
          } catch {
            /* ignore */
          }
          if (i % 10 === 0) {
            setLoadProgress(`Reading pages… ${i}/${count}`);
            await new Promise((r) => setTimeout(r, 0));
          }
        }

        let nextFields: ExistingFormField[] = [];
        try {
          const { listFormFields } = await import("@/lib/pdf/forms");
          const fields = await listFormFields(bytes);
          nextFields = fields.slice(0, 200).map(field => ({ ...field, pageSrcIndex: -1 }));
        } catch {
          // A PDF with no readable form inventory can still be edited.
        }

        resetAll();
        pdfDocRef.current = doc;
        pdfBytesRef.current = bytes;
        setExistingFields(nextFields);
        setFileName(name);
        setPages(nextPages);
        setActivePageKey(nextPages[0]?.key ?? null);
        const snap: EditorSnapshot = { pages: nextPages, overlays: [], fills: [] };
        stateRef.current = snap;
        setOverlays([]);
        setFills([]);
        setPast([]);
        setFuture([]);
        setStage("editor");
        setActiveDocument({ name, size, pageCount: count, bytes });
        setAutoFit(true);
      } catch (err: any) {
        void loadingTask?.destroy().catch(() => {});
        const msg = String(err?.message ?? err);
        if (bytes && (err?.name === "PasswordException" || /password/i.test(msg))) {
          pendingPdfRef.current = { bytes, name, size };
          setPasswordError(pwd ? "Incorrect password. Try again." : null);
          setStage("password");
        } else {
          pushToast("error", `Could not open this PDF: ${msg.slice(0, 160)}`);
          setStage(pdfDocRef.current ? "editor" : "upload");
        }
      } finally {
        openingPdfRef.current = false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pushToast, resetAll]
  );

  const handleFiles = useCallback(
    async (files: FileList | File[] | null) => {
      if (!files || files.length === 0) return;
      const file = files[0];
      if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
        pushToast("error", "Please choose a PDF file.");
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        pushToast("error", `File is larger than ~50 MB (${formatFileSize(file.size)}). Split it first, then edit.`);
        return;
      }
      selectedPdfRef.current = true;
      await openPdfBytes(async () => new Uint8Array(await file.arrayBuffer()), file.name, file.size);
    },
    [openPdfBytes, pushToast]
  );

  const submitPassword = useCallback(async () => {
    const pending = pendingPdfRef.current;
    if (!pending) return;
    await openPdfBytes(async () => pending.bytes, pending.name, pending.size, password);
  }, [openPdfBytes, password]);

  /* Auto-load PDF from home page or IndexedDB store */
  useEffect(() => {
    if (stage !== "upload") return;
    let cancelled = false;
    const tryLoad = async () => {
      let doc = getActiveDocument();
      if (!doc || !doc.bytes || doc.bytes.length === 0) {
        doc = await loadPersistedActiveDocument();
      }
      if (cancelled || selectedPdfRef.current || !doc || !doc.bytes || doc.bytes.length === 0) return;
      const { bytes, name, size } = doc;
      void openPdfBytes(async () => bytes, name, size);
    };
    void tryLoad();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- text blocks ---------------- */

  const ensureBlocks = useCallback(
    async (srcIndex: number) => {
      const doc = pdfDocRef.current;
      const pdfjs = pdfjsRef.current;
      if (!doc || !pdfjs) return;
      const cached = blocksCacheRef.current.get(srcIndex);
      if (!cached) {
        if (blocksLoadingSrc[srcIndex]) return;
        setBlocksLoadingSrc((m) => ({ ...m, [srcIndex]: true }));
        try {
          const res = await extractPageBlocks(pdfjs, doc, srcIndex + 1);
          if (pdfDocRef.current !== doc) return;
          blocksCacheRef.current.set(srcIndex, res.blocks);
          setBlocksBySrc((m) => ({ ...m, [srcIndex]: res.blocks }));
          setExistingImagesBySrc((m) => ({ ...m, [srcIndex]: res.existingImages || [] }));
          setScannedSrcPages((m) => ({ ...m, [srcIndex]: res.isScanned }));
          // Preload matched webfonts so overlays measure correctly.
          try {
            const seen = new Set<string>();
            for (const b of res.blocks) {
              if (seen.has(b.matchedFontId)) continue;
              seen.add(b.matchedFontId);
              const fam = b.matchedFontId.startsWith("Noto")
                ? b.matchedFontId.replace(/([a-z])([A-Z])/g, "$1 $2")
                : b.matchedFontId;
              void document.fonts?.load?.(`12px "${fam}"`).catch(() => []);
            }
          } catch {
            /* ignore */
          }
        } catch {
          /* leave empty */
        } finally {
          if (pdfDocRef.current === doc) setBlocksLoadingSrc((m) => {
            const next = { ...m };
            delete next[srcIndex];
            return next;
          });
        }
        return;
      }
      // Harvest retry: fonts resolve into page.commonObjs on render, so a
      // second pass (after PageView painted) can pick up embedded subsets
      // that were unavailable during the first extraction.
      const missing = cached.filter((b) => !b.embeddedBytes);
      if (missing.length === 0) return;
      try {
        const { harvestEmbeddedFont } = await import("@/lib/pdf/edit-pdf/text-extraction");
        const pg = await doc.getPage(srcIndex + 1);
        let changed = false;
        const byKey = new Map<string, TextBlock[]>();
        for (const b of missing) {
          const arr = byKey.get(b.fontKey) ?? [];
          arr.push(b);
          byKey.set(b.fontKey, arr);
        }
        const { matchBundledFontId } = await import("@/lib/pdf/edit-pdf/font-matching");
        for (const [fontKey, list] of byKey) {
          try {
            const h = await harvestEmbeddedFont(pg, srcIndex + 1, fontKey);
            if (h) {
              for (const b of list) {
                b.embeddedBytes = h.bytes;
                b.embeddedFamily = h.family;
                b.hasEmbeddedFont = h.registered;
              }
              changed = true;
            }
            // Inspect resolved font object for better family/serif detection
            try {
              const fobj = pg?.commonObjs?.get?.(fontKey);
              if (fobj) {
                const realName = fobj.name || fobj.fallbackName;
                for (const b of list) {
                  if (realName && (b.fontName.startsWith("g_") || b.fontName === "Helvetica")) {
                    b.fontName = realName;
                    b.matchedFontId = matchBundledFontId(realName, b.text);
                    changed = true;
                  }
                  if (typeof fobj.serif === "boolean" && fobj.serif && b.matchedFontId === "NotoSans") {
                    b.matchedFontId = "Tinos";
                    changed = true;
                  }
                  if (typeof fobj.bold === "boolean" && fobj.bold) {
                    b.bold = true;
                    changed = true;
                  }
                }
              }
            } catch {
              /* ignore */
            }
          } catch {
            /* keep fallback */
          }
        }
        try {
          await (pg as any).cleanup?.();
        } catch {
          /* ignore */
        }
        if (changed && pdfDocRef.current === doc) {
          const next = [...cached];
          blocksCacheRef.current.set(srcIndex, next);
          setBlocksBySrc((m) => ({ ...m, [srcIndex]: next }));
        }
      } catch {
        /* ignore */
      }
    },
    [blocksLoadingSrc]
  );

  const findBlock = useCallback(
    (blockId: string): TextBlock | null => {
      for (const key of Object.keys(blocksBySrc)) {
        const hit = blocksBySrc[Number(key)]?.find((b) => b.id === blockId);
        if (hit) return hit;
      }
      return null;
    },
    [blocksBySrc]
  );

  /* ---------------- inline in-place editing ---------------- */

  const closeInline = useCallback(() => {
    const curEditing = editingRef.current;
    const curVal = inlineValueRef.current;
    if (curEditing && curVal) {
      commit((s) => {
        const exIdx = s.overlays.findIndex(
          (o) => o.kind === "edit" && (o as EditTextOverlay).blockId === curEditing.blockId
        );
        if (exIdx >= 0) {
          const ex = s.overlays[exIdx] as EditTextOverlay;
          const block = findBlock(curEditing.blockId);
          if (block && inlineInitialRef.current?.isOriginal && JSON.stringify(curVal) === JSON.stringify(inlineInitialRef.current.value) && ex.x === block.x && ex.y === block.y && ex.wrapW === Math.max(20, block.boxW)) {
            return { ...s, overlays: s.overlays.filter((_, index) => index !== exIdx) };
          }
          const updated: EditTextOverlay = {
            ...ex,
            text: curVal.text,
            fontId: curVal.fontId,
            fontSize: curVal.fontSize,
            colorHex: curVal.colorHex,
            bold: curVal.bold,
            italic: curVal.italic,
            underline: curVal.underline,
            align: curVal.align,
          };
          const nextOverlays = [...s.overlays];
          nextOverlays[exIdx] = updated;
          return { ...s, overlays: nextOverlays };
        }
        return s;
      }, false);
    }
    endTransient();
    setEditing(null);
    editingRef.current = null;
    setInlineValue(null);
    setFallbackNotice(false);
  }, [commit, endTransient, findBlock]);

  const startEdit = useCallback(
    (pageKey: string, block: TextBlock, bgHex = "#ffffff", textHex?: string) => {
      if (editingRef.current?.blockId === block.id && editingRef.current.pageKey === pageKey) return;
      // 1. Commit and finalize any existing transient editing state immediately
      if (editingRef.current && editingRef.current.blockId !== block.id) {
        closeInline();
      } else {
        endTransient();
      }

      // 2. Load existing or initialize new text value
      const existing = stateRef.current.overlays.find(
        (o) => o.kind === "edit" && (o as EditTextOverlay).blockId === block.id
      ) as EditTextOverlay | undefined;

      const textColor =
        textHex && textHex.toLowerCase() !== "#ffffff"
          ? textHex
          : block.colorHex && block.colorHex.toLowerCase() !== "#ffffff"
            ? block.colorHex
            : "#000000";

      const initialVal: InlineTextValue = existing
        ? {
            text: existing.text,
            fontId: existing.fontId,
            fontSize: existing.fontSize,
            colorHex: existing.colorHex,
            bold: existing.bold,
            italic: existing.italic,
            underline: existing.underline,
            align: existing.align,
          }
        : {
            text: block.text,
            fontId: sourceFontId(block),
            fontSize: Math.round(block.fontSize * 10) / 10,
            colorHex: textColor,
            bold: block.bold,
            italic: block.italic,
            underline: false,
            align: "left",
          };

      const bg = existing ? existing.bgHex : bgHex;
      setInlineValue(initialVal);
      inlineValueRef.current = initialVal;
      inlineInitialRef.current = { value: { ...initialVal }, isOriginal: !existing };
      setInlineBg(bg);
      inlineBgRef.current = bg;
      setFallbackNotice(existing ? existing.fallbackNotice : false);

      setEditing({ pageKey, blockId: block.id });
      editingRef.current = { pageKey, blockId: block.id };

      // Immediately register the edit overlay so it is never missing from the document or preview
      commit((s) => {
        const exIdx = s.overlays.findIndex(
          (o) => o.kind === "edit" && (o as EditTextOverlay).blockId === block.id
        );
        if (exIdx >= 0) return s;
        const newOv: EditTextOverlay = {
          id: newOverlayId("edit"),
          kind: "edit",
          pageKey,
          blockId: block.id,
          text: initialVal.text,
          fontId: initialVal.fontId,
          fontSize: initialVal.fontSize,
          colorHex: initialVal.colorHex,
          bold: initialVal.bold,
          italic: initialVal.italic,
          underline: initialVal.underline,
          align: initialVal.align,
          x: block.x,
          y: block.y,
          wrapW: Math.max(20, block.boxW),
          rotation: block.rotation,
          lineHeight: block.lineHeight,
          bgHex: bg,
          saveFontId: block.matchedFontId,
          fallbackNotice: false,
        };
        return { ...s, overlays: [...s.overlays, newOv] };
      }, false);

      setSelectedId(null);
      setTool("text");
    },
    [closeInline, commit, endTransient]
  );

  const patchInline = useCallback(
    (patch: Partial<InlineTextValue>) => {
      const curEditing = editingRef.current;
      if (!curEditing) return;

      const prev = inlineValueRef.current;
      const nextVal: InlineTextValue = prev
        ? { ...prev, ...patch }
        : {
            text: patch.text ?? "",
            fontId: patch.fontId ?? "Arimo",
            fontSize: patch.fontSize ?? 12,
            colorHex: patch.colorHex ?? "#000000",
            bold: patch.bold ?? false,
            italic: patch.italic ?? false,
            underline: patch.underline ?? false,
            align: patch.align ?? "left",
          };

      inlineValueRef.current = nextVal;
      setInlineValue(nextVal);

      ensureTransient();
      const block = findBlock(curEditing.blockId);

      commit((s) => {
        const exIdx = s.overlays.findIndex(
          (o) => o.kind === "edit" && (o as EditTextOverlay).blockId === curEditing.blockId
        );
        if (exIdx >= 0) {
          const ex = s.overlays[exIdx] as EditTextOverlay;
          const updated: EditTextOverlay = {
            ...ex,
            text: nextVal.text,
            fontId: nextVal.fontId,
            fontSize: nextVal.fontSize,
            colorHex: nextVal.colorHex,
            bold: nextVal.bold,
            italic: nextVal.italic,
            underline: nextVal.underline,
            align: nextVal.align,
          };
          const nextOverlays = [...s.overlays];
          nextOverlays[exIdx] = updated;
          return { ...s, overlays: nextOverlays };
        } else if (block) {
          const newOv: EditTextOverlay = {
            id: newOverlayId("edit"),
            kind: "edit",
            pageKey: curEditing.pageKey,
            blockId: block.id,
            text: nextVal.text,
            fontId: nextVal.fontId,
            fontSize: nextVal.fontSize,
            colorHex: nextVal.colorHex,
            bold: nextVal.bold,
            italic: nextVal.italic,
            underline: nextVal.underline,
            align: nextVal.align,
            x: block.x,
            y: block.y,
            wrapW: Math.max(20, block.boxW),
            rotation: block.rotation,
            lineHeight: block.lineHeight,
            bgHex: inlineBgRef.current,
            saveFontId: block.matchedFontId,
            fallbackNotice: false,
          };
          return { ...s, overlays: [...s.overlays, newOv] };
        }
        return s;
      }, false);
    },
    [commit, ensureTransient, findBlock]
  );

  // Glyphs coverage check for embedded fonts
  useEffect(() => {
    if (!editing || !inlineValue) return;
    const block = findBlock(editing.blockId);
    // Original text already renders with its source font. Only new text needs
    // subset coverage validation; selecting text must not replace its font.
    if (!block || inlineValue.text === block.text || !inlineValue.fontId.startsWith("embedded:") || !block.embeddedBytes) {
      setFallbackNotice(false);
      return;
    }
    let cancelled = false;
    void checkGlyphCoverage(block.embeddedBytes, block.id, inlineValue.text).then(({ covered }) => {
      if (!cancelled) setFallbackNotice(!covered);
    });
    return () => { cancelled = true; };
  }, [editing, inlineValue, findBlock]);

  const moveInline = useCallback(
    (dxPdf: number, dyPdf: number) => {
      if (!editing) return;
      ensureTransient();
      commit(
        (s) => {
          const exIdx = s.overlays.findIndex(
            (o) => o.kind === "edit" && (o as EditTextOverlay).blockId === editing.blockId
          );
          if (exIdx >= 0) {
            const ex = s.overlays[exIdx] as EditTextOverlay;
            const updated: EditTextOverlay = {
              ...ex,
              x: ex.x + dxPdf,
              y: ex.y + dyPdf,
            };
            const nextOverlays = [...s.overlays];
            nextOverlays[exIdx] = updated;
            return { ...s, overlays: nextOverlays };
          }
          const block = findBlock(editing.blockId);
          if (!block) return s;
          const initial = inlineValue || {
            text: block.text,
            fontId: sourceFontId(block),
            fontSize: block.fontSize,
            colorHex: block.colorHex,
            bold: block.bold,
            italic: block.italic,
            underline: false,
            align: "left" as const,
          };
          const newOv: EditTextOverlay = {
            id: newOverlayId("edit"),
            kind: "edit",
            pageKey: editing.pageKey,
            blockId: block.id,
            text: initial.text,
            fontId: initial.fontId,
            fontSize: initial.fontSize,
            colorHex: initial.colorHex,
            bold: initial.bold,
            italic: initial.italic,
            underline: initial.underline,
            align: initial.align,
            x: block.x + dxPdf,
            y: block.y + dyPdf,
            wrapW: Math.max(20, block.boxW),
            rotation: block.rotation,
            lineHeight: block.lineHeight,
            bgHex: inlineBgRef.current,
            saveFontId: block.matchedFontId,
            fallbackNotice: false,
          };
          return { ...s, overlays: [...s.overlays, newOv] };
        },
        false
      );
    },
    [commit, editing, ensureTransient, findBlock, inlineValue]
  );

  const resizeInlineWidth = useCallback(
    (dWrapPdf: number) => {
      if (!editing) return;
      ensureTransient();
      commit(
        (s) => ({
          ...s,
          overlays: s.overlays.map((o) =>
            o.kind === "edit" && (o as EditTextOverlay).blockId === editing.blockId
              ? { ...(o as EditTextOverlay), wrapW: Math.max(20, (o as EditTextOverlay).wrapW + dWrapPdf) }
              : o
          ),
        }),
        false
      );
    },
    [commit, editing, ensureTransient]
  );

  const deleteInline = useCallback(() => {
    if (!editing) return;
    ensureTransient();
    setInlineValue((v) => (v ? { ...v, text: "" } : v));
    commit(
      (s) => {
        const block = findBlock(editing.blockId);
        const ex = s.overlays.find((o) => o.kind === "edit" && (o as EditTextOverlay).blockId === editing.blockId);
        if (ex) {
          return {
            ...s,
            overlays: s.overlays.map((o) => (o.id === ex.id ? { ...(o as EditTextOverlay), text: "" } : o)),
          };
        }
        if (!block) return s;
        const ov: EditTextOverlay = {
          id: newOverlayId("edit"),
          kind: "edit",
          pageKey: editing.pageKey,
          blockId: block.id,
          text: "",
          fontId: sourceFontId(block),
          fontSize: block.fontSize,
          colorHex: block.colorHex,
          bold: block.bold,
          italic: block.italic,
          underline: false,
          align: "left",
          x: block.x,
          y: block.y,
          wrapW: Math.max(20, block.boxW),
          rotation: block.rotation,
          lineHeight: block.lineHeight,
          bgHex: "#ffffff",
          saveFontId: block.matchedFontId,
          fallbackNotice: false,
        };
        return { ...s, overlays: [...s.overlays, ov] };
      },
      false
    );
  }, [commit, editing, ensureTransient, findBlock]);

  /* ---------------- overlay ops ---------------- */

  const patchOverlay = useCallback(
    (id: string, patch: Partial<Overlay>) => {
      commit(
        (s) => ({ ...s, overlays: s.overlays.map((o) => (o.id === id ? ({ ...o, ...patch } as Overlay) : o)) }),
        false
      );
    },
    [commit]
  );

  const deleteOverlay = useCallback(
    (id: string) => {
      commit((s) => ({ ...s, overlays: s.overlays.filter((o) => o.id !== id) }));
      setSelectedId((sel) => (sel === id ? null : sel));
    },
    [commit]
  );

  const duplicateOverlay = useCallback(
    (id: string) => {
      const ov = stateRef.current.overlays.find((o) => o.id === id);
      if (!ov) return;
      const newId = newOverlayId(ov.kind);
      const offset = 15;
      let copy: Overlay;
      const anyO = ov as any;
      if (anyO.rect) {
        copy = {
          ...ov,
          id: newId,
          rect: { ...anyO.rect, x: anyO.rect.x + offset, y: anyO.rect.y - offset },
        } as any;
      } else if (anyO.x !== undefined && anyO.y !== undefined) {
        copy = {
          ...ov,
          id: newId,
          x: anyO.x + offset,
          y: anyO.y - offset,
        } as any;
      } else {
        copy = { ...ov, id: newId };
      }
      commit((s) => ({ ...s, overlays: [...s.overlays, copy] }));
      setSelectedId(newId);
      pushToast("info", "Object duplicated.");
    },
    [commit, pushToast]
  );

  const removeExistingImage = useCallback(
    (pageKey: string, img: PdfExistingImage) => {
      const wo: WhiteoutOverlay = {
        id: newOverlayId("wo"),
        kind: "whiteout",
        pageKey,
        rect: {
          x: img.rect.x - 1,
          y: img.rect.y - 1,
          w: img.rect.w + 2,
          h: img.rect.h + 2,
        },
        colorHex: "#ffffff",
      };
      commit((s) => ({ ...s, overlays: [...s.overlays, wo] }));
      setSelectedId(null);
      pushToast("success", "Image removed from PDF.");
    },
    [commit, pushToast]
  );

  const replaceExistingImage = useCallback(
    (pageKey: string, img: PdfExistingImage) => {
      pendingReplaceImageRef.current = { pageKey, img };
      imagePickerRef.current?.click();
    },
    []
  );

  const duplicateEditingLine = useCallback(() => {
    if (!editing || !inlineValue) return;
    const block = findBlock(editing.blockId);
    if (!block) return;
    const ov: AddTextOverlay = {
      id: newOverlayId("txt"),
      kind: "text",
      pageKey: editing.pageKey,
      text: inlineValue.text,
      fontId: inlineValue.fontId,
      fontSize: inlineValue.fontSize,
      colorHex: inlineValue.colorHex,
      bold: inlineValue.bold,
      italic: inlineValue.italic,
      underline: inlineValue.underline,
      align: inlineValue.align,
      x: block.x,
      y: block.y - Math.max(14, block.lineHeight || block.fontSize * 1.2),
      wrapW: Math.max(20, block.boxW),
      rotation: block.rotation,
    };
    commit((s) => ({ ...s, overlays: [...s.overlays, ov] }));
    setSelectedId(ov.id);
    pushToast("info", "Line duplicated.");
  }, [editing, inlineValue, commit, findBlock, pushToast]);

  const selectedOverlay: Overlay | null = useMemo(
    () => overlays.find((o) => o.id === selectedId) ?? null,
    [overlays, selectedId]
  );

  const nudgeSelected = useCallback(
    (dx: number, dy: number) => {
      if (!selectedId) return;
      ensureTransient();
      commit(
        (s) => ({
          ...s,
          overlays: s.overlays.map((o) => {
            if (o.id !== selectedId) return o;
            const anyO = o as any;
            if (anyO.rect) return { ...o, rect: { ...anyO.rect, x: anyO.rect.x + dx, y: anyO.rect.y + dy } } as Overlay;
            if (o.kind === "edit" || o.kind === "text") return { ...o, x: anyO.x + dx, y: anyO.y + dy } as Overlay;
            if (o.kind === "draw") {
              return { ...o, points: anyO.points.map((p: PdfPoint) => ({ x: p.x + dx, y: p.y + dy })) } as Overlay;
            }
            if (o.kind === "annot") {
              const q = [...anyO.quads];
              for (let i = 0; i < q.length; i += 2) {
                q[i] += dx;
                q[i + 1] += dy;
              }
              return { ...o, quads: q } as Overlay;
            }
            return o;
          }),
        }),
        false
      );
    },
    [commit, ensureTransient, selectedId]
  );

  const clipboardRef = useRef<Overlay | null>(null);
  const copySelected = useCallback(() => {
    const sel = stateRef.current.overlays.find((o) => o.id === selectedId);
    if (sel) clipboardRef.current = JSON.parse(JSON.stringify(sel));
  }, [selectedId]);

  const pasteClipboard = useCallback(() => {
    const c = clipboardRef.current;
    if (!c) return;
    const targetKey = activePageKey ?? stateRef.current.pages[0]?.key;
    if (!targetKey) return;
    const copy = { ...JSON.parse(JSON.stringify(c)), id: newOverlayId("paste"), pageKey: targetKey } as Overlay;
    const anyC = copy as any;
    if (anyC.rect) anyC.rect = { ...anyC.rect, x: anyC.rect.x + 12, y: anyC.rect.y - 12 };
    else if (copy.kind === "edit" || copy.kind === "text") {
      anyC.x += 12;
      anyC.y -= 12;
    }
    if (copy.kind === "form") anyC.name = `${anyC.name}-copy`;
    if (copy.kind === "edit") {
      // Pasted edits detach from the source block (become plain copies).
      (copy as any).kind = "text";
      delete (copy as any).blockId;
    }
    commit((s) => ({ ...s, overlays: [...s.overlays, copy] }));
    setSelectedId(copy.id);
    pushToast("success", "Pasted. Drag to position.");
  }, [activePageKey, commit, pushToast]);

  /* ---------------- page ops ---------------- */

  const activePageIndex = useMemo(
    () => Math.max(0, pages.findIndex((p) => p.key === activePageKey)),
    [pages, activePageKey]
  );

  const deletePage = useCallback(() => {
    if (pages.length <= 1) {
      pushToast("error", "A document needs at least one page.");
      return;
    }
    const idx = activePageIndex;
    const [removed] = pages.slice(idx, idx + 1);
    if (!removed) return;
    commit((s) => ({
      ...s,
      pages: s.pages.filter((p) => p.key !== removed.key),
      overlays: s.overlays.filter((o) => o.pageKey !== removed.key),
    }));
    setActivePageKey(pages[Math.min(idx, pages.length - 2)]?.key ?? null);
    pushToast("info", `Deleted page ${idx + 1}. Undo restores it.`);
  }, [activePageIndex, commit, pages, pushToast]);

  const rotateActivePage = useCallback(() => {
    const key = activePageKey;
    if (!key) return;
    commit((s) => ({
      ...s,
      pages: s.pages.map((p) => (p.key === key ? { ...p, rotateDelta: (p.rotateDelta + 90) % 360 } : p)),
    }));
  }, [activePageKey, commit]);

  const insertBlankAfterActive = useCallback((afterKey?: string) => {
    const idx = afterKey ? Math.max(0, pages.findIndex(p => p.key === afterKey)) : activePageIndex;
    const ref = pages[idx];
    const w = ref?.width ?? 595;
    const h = ref?.height ?? 842;
    const np: EditorPage = { key: newPageKey("blank"), src: { kind: "blank", width: w, height: h }, rotateDelta: 0, width: w, height: h, srcRotation: 0 };
    commit((s) => {
      const arr = [...s.pages];
      arr.splice(idx + 1, 0, np);
      return { ...s, pages: arr };
    });
    setActivePageKey(np.key);
    pushToast("success", "Blank page inserted.");
  }, [activePageIndex, commit, pages, pushToast]);

  const movePage = useCallback(
    (from: number, to: number) => {
      if (from === to || from < 0 || to < 0 || from >= pages.length || to >= pages.length) return;
      commit((s) => {
        const arr = [...s.pages];
        const [m] = arr.splice(from, 1);
        arr.splice(to, 0, m);
        return { ...s, pages: arr };
      });
    },
    [commit, pages.length]
  );

  /* ---------------- creation commits ---------------- */

  const commitRect = useCallback(
    (pageKey: string, usedTool: EditorToolId, rect: PdfRect) => {
      const norm: PdfRect = {
        x: Math.round(rect.x * 10) / 10,
        y: Math.round(rect.y * 10) / 10,
        w: Math.max(4, Math.round(rect.w * 10) / 10),
        h: Math.max(4, Math.round(rect.h * 10) / 10),
      };
      if (usedTool === "whiteout") {
        commit((s) => ({
          ...s,
          overlays: [...s.overlays, { id: newOverlayId("wo"), kind: "whiteout", pageKey, rect: norm, colorHex: whiteoutHex }],
        }));
      } else if (usedTool === "rect" || usedTool === "ellipse" || usedTool === "line" || usedTool === "arrow") {
        commit((s) => ({
          ...s,
          overlays: [
            ...s.overlays,
            {
              id: newOverlayId("sh"),
              kind: "shape",
              pageKey,
              shape: usedTool,
              rect: norm,
              strokeHex,
              fillHex: usedTool === "rect" || usedTool === "ellipse" ? fillHex : null,
              strokeW,
            },
          ],
        }));
      } else if (usedTool === "link") {
        setLinkDraft({ pageKey, rect: norm });
        setLinkUrl("");
        setLinkDest("");
      } else if (usedTool === "formText" || usedTool === "formCheck" || usedTool === "formRadio") {
        const n = stateRef.current.overlays.filter((o) => o.kind === "form").length + 1;
        const fieldType = usedTool === "formText" ? "text" : usedTool === "formCheck" ? "check" : "radio";
        commit((s) => ({
          ...s,
          overlays: [
            ...s.overlays,
            {
              id: newOverlayId("form"),
              kind: "form",
              pageKey,
              fieldType,
              rect: norm.w < 20 || norm.h < 14 ? { ...norm, w: Math.max(norm.w, 120), h: Math.max(norm.h, 22) } : norm,
              name: `Field ${n}`,
              value: fieldType === "text" ? "" : fieldType === "check" ? "false" : `Option ${n}`,
            },
          ],
        }));
        pushToast("info", "Form field placed. Rename it in the properties panel.");
      }
    },
    [commit, fillHex, pushToast, strokeHex, strokeW, whiteoutHex]
  );

  const commitDraw = useCallback(
    (pageKey: string, points: PdfPoint[]) => {
      commit((s) => ({
        ...s,
        overlays: [...s.overlays, { id: newOverlayId("draw"), kind: "draw", pageKey, points, strokeHex, strokeW: Math.max(1, strokeW) }],
      }));
    },
    [commit, strokeHex, strokeW]
  );

  const createAnnot = useCallback(
    (pageKey: string, subtype: AnnotSubtype, quads: number[]) => {
      commit((s) => ({
        ...s,
        overlays: [...s.overlays, { id: newOverlayId("an"), kind: "annot", pageKey, subtype, quads, colorHex: annotHex }],
      }));
      pushToast("success", `${subtype === "highlight" ? "Highlight" : subtype === "underline" ? "Underline" : "Strikethrough"} added.`);
    },
    [annotHex, commit, pushToast]
  );

  const pageClick = useCallback(
    (pageKey: string, pt: PdfPoint) => {
      setActivePageKey(pageKey);
      if (editingRef.current) {
        closeInline();
        return;
      }
      if (tool === "addText") {
        commit((s) => ({
          ...s,
          overlays: [
            ...s.overlays,
            {
              id: newOverlayId("txt"),
              kind: "text",
              pageKey,
              text: "New text",
              fontId: "std-Helvetica",
              fontSize: 12,
              colorHex: "#000000",
              bold: false,
              italic: false,
              underline: false,
              align: "left",
              x: Math.round(pt.x),
              y: Math.round(pt.y),
              wrapW: 300,
              rotation: 0,
            },
          ],
        }));
      } else if (tool === "image") {
        pendingImagePointRef.current = { pageKey, x: pt.x, y: pt.y };
        imagePickerRef.current?.click();
      } else if (tool === "sign") {
        if (armedSign) {
          placeImageOverlay(pageKey, pt, armedSign.dataUrl, armedSign.mime, "sign");
          setArmedSign(null);
        } else {
          setSignModalOpen(true);
        }
      } else if (tool === "formText" || tool === "formCheck" || tool === "formRadio") {
        commitRect(pageKey, tool, { x: pt.x, y: pt.y - 22, w: 140, h: 22 });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tool, armedSign, commit, commitRect]
  );

  const placeImageOverlay = useCallback(
    (pageKey: string, pt: PdfPoint, dataUrl: string, mime: string, kind: "image" | "sign") => {
      const img = new Image();
      img.onload = () => {
        const aspect = img.naturalWidth > 0 && img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1.5;
        const w = kind === "sign" ? 160 : 200;
        commit((s) => ({
          ...s,
          overlays: [
            ...s.overlays,
            { id: newOverlayId(kind), kind, pageKey, dataUrl, mime, rect: { x: Math.round(pt.x - w / 2), y: Math.round(pt.y - (w / aspect) / 2), w, h: Math.round((w / aspect) * 10) / 10 } },
          ],
        }));
        pushToast("success", kind === "sign" ? "Signature placed. Drag to position." : "Image placed. Drag corners to resize.");
      };
      img.onerror = () => pushToast("error", "Could not read that image.");
      img.src = dataUrl;
    },
    [commit, pushToast]
  );

  const handleImageFile = useCallback(
    async (file: File | undefined) => {
      const at = pendingImagePointRef.current;
      pendingImagePointRef.current = null;
      const replace = pendingReplaceImageRef.current;
      pendingReplaceImageRef.current = null;

      if (!file) return;
      if (!/^image\/(png|jpe?g|webp|svg\+xml)$/i.test(file.type)) {
        pushToast("error", "Supported formats: PNG, JPG, WebP, SVG.");
        return;
      }
      const buf = await file.arrayBuffer();
      const blob = new Blob([buf], { type: file.type });
      const dataUrl = await new Promise<string>((resolve) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result));
        fr.readAsDataURL(blob);
      });

      if (replace) {
        const { pageKey, img } = replace;
        const wo: WhiteoutOverlay = {
          id: newOverlayId("wo"),
          kind: "whiteout",
          pageKey,
          rect: { x: img.rect.x - 1, y: img.rect.y - 1, w: img.rect.w + 2, h: img.rect.h + 2 },
          colorHex: "#ffffff",
        };
        const newOv = {
          id: newOverlayId("image"),
          kind: "image" as const,
          pageKey,
          dataUrl,
          mime: file.type,
          rect: { x: img.rect.x, y: img.rect.y, w: img.rect.w, h: img.rect.h },
        };
        commit((s) => ({ ...s, overlays: [...s.overlays, wo, newOv] }));
        setSelectedId(newOv.id);
        pushToast("success", "Image replaced.");
        return;
      }

      const targetKey = at?.pageKey || activePageKey || stateRef.current.pages[0]?.key;
      const targetPage = stateRef.current.pages.find((p) => p.key === targetKey);
      const targetPt = at
        ? { x: at.x, y: at.y }
        : { x: (targetPage?.width || 612) / 2, y: (targetPage?.height || 792) / 2 };

      if (targetKey) {
        placeImageOverlay(targetKey, targetPt, dataUrl, file.type, "image");
      }
    },
    [activePageKey, commit, placeImageOverlay, pushToast]
  );

  const commitLinkDraft = useCallback(() => {
    if (!linkDraft) return;
    if (!linkUrl.trim() && !linkDest) {
      pushToast("error", "Enter a URL or pick a destination page.");
      return;
    }
    commit((s) => ({
      ...s,
      overlays: [
        ...s.overlays,
        { id: newOverlayId("link"), kind: "link", pageKey: linkDraft.pageKey, rect: linkDraft.rect, url: linkUrl.trim(), destPageKey: linkDest || null },
      ],
    }));
    setLinkDraft(null);
    pushToast("success", "Link annotation created.");
  }, [commit, linkDest, linkDraft, linkUrl, pushToast]);

  const setFillValue = useCallback(
    (name: string, value: string) => {
      commit((s) => {
        const rest = s.fills.filter((f) => f.name !== name);
        return { ...s, fills: [...rest, { name, value }] };
      });
    },
    [commit]
  );

  /* ---------------- zoom ---------------- */

  const fitWidth = useCallback(() => {
    const el = scrollRef.current;
    setAutoFit(true);
    if (!el || pages.length === 0) return;
    const pg = pages[Math.min(activePageIndex, pages.length - 1)];
    if (!pg) return;
    const rot = (pg.srcRotation + pg.rotateDelta) % 360;
    const dispW = rot % 180 === 0 ? pg.width : pg.height;
    const style = getComputedStyle(el);
    const avail = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 8;
    if (avail <= 0 || dispW <= 0) return;
    setZoom(Math.min(3, Math.max(0.1, avail / dispW)));
  }, [activePageIndex, pages]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || stage !== "editor" || !autoFit) return;
    const observer = new ResizeObserver(() => fitWidth());
    observer.observe(el);
    fitWidth();
    return () => observer.disconnect();
  }, [stage, autoFit, fitWidth]);
  const zoomIn = useCallback(() => { setAutoFit(false); setZoom(z => Math.min(3, +(z + .15).toFixed(2))); }, []);
  const zoomOut = useCallback(() => { setAutoFit(false); setZoom(z => Math.max(.1, +(z - .15).toFixed(2))); }, []);
  const goToPage = (index: number) => {
    const page = pages[index];
    if (!page) return;
    setActivePageKey(page.key);
    document.getElementById("editpdf-page-" + page.key)?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  // Pinch-to-zoom on touch devices (two fingers; single finger still scrolls).
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || stage !== "editor") return;
    let lastDist = 0;
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2) {
        lastDist = 0;
        return;
      }
      e.preventDefault();
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (lastDist > 0 && d > 0) {
        setAutoFit(false);
        const ratio = d / lastDist;
        setZoom((z) => Math.min(4, Math.max(0.3, z * ratio)));
      }
      lastDist = d;
    };
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => el.removeEventListener("touchmove", onTouchMove);
  }, [stage]);

  /* ---------------- keyboard ---------------- */

  useEffect(() => {
    if (stage !== "editor") return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "TEXTAREA" ||
          target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (typing) return; // let native field undo work
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        if (typing) return;
        e.preventDefault();
        redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleDownloadRef.current?.();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFindReplaceOpen(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        if (typing) return;
        e.preventDefault();
        copySelected();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
        if (typing) return;
        e.preventDefault();
        endTransient();
        pasteClipboard();
        return;
      }
      if (e.key === "Escape") {
        if (signModalOpen) setSignModalOpen(false);
        else if (linkDraft) setLinkDraft(null);
        else if (editing) closeInline();
        else {
          setSelectedId(null);
        }
        return;
      }
      if (typing) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId) {
          e.preventDefault();
          endTransient();
          deleteOverlay(selectedId);
        }
        return;
      }
      if (e.key.startsWith("Arrow") && selectedId) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        if (e.key === "ArrowLeft") nudgeSelected(-step, 0);
        else if (e.key === "ArrowRight") nudgeSelected(step, 0);
        else if (e.key === "ArrowUp") nudgeSelected(0, step);
        else if (e.key === "ArrowDown") nudgeSelected(0, -step);
        return;
      }
      if (e.key === "v" || e.key === "V") setTool("select");
      if (e.key === "t" || e.key === "T") setTool("text");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    stage,
    selectedId,
    editing,
    signModalOpen,
    linkDraft,
    undo,
    redo,
    copySelected,
    pasteClipboard,
    endTransient,
    deleteOverlay,
    nudgeSelected,
    closeInline,
  ]);

  // Commit transient drags when pointer is released anywhere.
  useEffect(() => {
    const up = () => endTransient();
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, [endTransient]);

  /* ---------------- export ---------------- */

  const handleDownload = useCallback(async () => {
    const bytes = pdfBytesRef.current;
    if (!bytes || pages.length === 0 || exportBusyRef.current) return;
    exportBusyRef.current = true;
    closeInline();
    setStage("processing");
    setProcessingLabel("Preparing pages…");
    try {
      await new Promise((r) => setTimeout(r, 40));
      const blockBoxById = new Map<string, PdfRect>();
      const embeddedBytesByBlock = new Map<string, Uint8Array>();
      for (const key of Object.keys(blocksBySrc)) {
        for (const b of blocksBySrc[Number(key)]) {
          blockBoxById.set(b.id, { x: b.boxX, y: b.boxY, w: b.boxW, h: b.boxH });
          if (b.embeddedBytes) embeddedBytesByBlock.set(b.id, b.embeddedBytes);
        }
      }
      const out = await exportEditedPdf(
        {
          originalBytes: bytes,
          pages: stateRef.current.pages,
          overlays: stateRef.current.overlays,
          fills: stateRef.current.fills,
          blockBoxById,
          embeddedBytesByBlock,
        },
        (s) => setProcessingLabel(s)
      );
      const base = fileName.replace(/\.pdf$/i, "") || "document";
      const finalName = `${base}-edited.pdf`;
      downloadBytes(out, finalName, "application/pdf");
      pushToast("success", "PDF changes applied and downloaded successfully.");
      setDoneName(finalName);
      setDoneBytes(out);
      try {
        window.history.pushState({ stage: "done" }, "", window.location.href);
      } catch {
        /* ignore */
      }
      setStage("done");
    } catch (err: any) {
      pushToast("error", `Export failed: ${String(err?.message ?? err).slice(0, 180)}`);
      setStage("editor");
    }
    finally { exportBusyRef.current = false; }
  }, [blocksBySrc, closeInline, fileName, pages.length, pushToast]);
  handleDownloadRef.current = handleDownload;

  const handleFindReplace = useCallback(
    async (find: string, replace: string, opts: { matchCase: boolean; wholeWord: boolean }) => {
      const doc = pdfDocRef.current;
      const pdfjs = pdfjsRef.current;
      const cur = stateRef.current;

      // Identify all original pages that have not yet had their blocks extracted
      const neededSrcIndices = Array.from(
        new Set(
          pages
            .filter((pg) => pg.src.kind === "orig" && !blocksCacheRef.current.get(pg.src.index))
            .map((pg) => (pg.src as { kind: "orig"; index: number }).index)
        )
      );

      let updatedBlocks = { ...blocksBySrc };

      if (neededSrcIndices.length > 0 && doc && pdfjs) {
        setStage("processing");
        setProcessingLabel(`Indexing pages for search… (0/${neededSrcIndices.length})`);
        try {
          let doneCount = 0;
          for (const srcIndex of neededSrcIndices) {
            try {
              const res = await extractPageBlocks(pdfjs, doc, srcIndex + 1);
              blocksCacheRef.current.set(srcIndex, res.blocks);
              updatedBlocks[srcIndex] = res.blocks;
            } catch {
              /* ignore individual page extraction errors */
            }
            doneCount++;
            setProcessingLabel(`Indexing pages for search… (${doneCount}/${neededSrcIndices.length})`);
          }
          setBlocksBySrc({ ...updatedBlocks });
        } finally {
          setStage("editor");
          setProcessingLabel("Working…");
        }
      }

      const res = applyFindReplace(cur, pages, updatedBlocks, find, replace, opts);
      if (res.count === 0) {
        pushToast("info", `No matches for "${find}".`);
        setFindReplaceOpen(false);
        return;
      }
      commit(() => res.snapshot);
      pushToast("success", `Replaced ${res.count} occurrence${res.count === 1 ? "" : "s"} across document.`);
      setFindReplaceOpen(false);
    },
    [pages, blocksBySrc, commit, pushToast]
  );

  const returnToEditor = useCallback(() => {
    if (typeof window !== "undefined" && window.history.state?.stage === "done") {
      window.history.back();
    } else {
      setStage("editor");
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      if (stage === "done") {
        setStage("editor");
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [stage]);

  /* ---------------- render ---------------- */

  const choosePdf = () => pdfPickerRef.current?.click();
  const pdfPicker = (
    <input
      ref={pdfPickerRef}
      type="file"
      accept="application/pdf,.pdf"
      className="hidden"
      onChange={(e) => {
        void handleFiles(e.currentTarget.files);
        e.currentTarget.value = "";
      }}
    />
  );

  if (stage === "upload" || stage === "password" || stage === "loading") {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-8">
        {pdfPicker}
        {stage === "upload" && (
          <div
            onClick={(e) => {
              const target = e.target as HTMLElement;
              if (!target.closest("[data-mode-pill]")) {
                choosePdf();
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFiles(e.dataTransfer.files);
            }}
            className="cursor-pointer rounded-2xl border border-dashed border-border bg-surface-subtle/30 p-8 text-center transition hover:border-primary/50 hover:bg-surface-subtle/60"
            role="button"
            tabIndex={0}
            aria-label="Open a PDF to edit"
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
                e.preventDefault();
                choosePdf();
              }
            }}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface text-foreground shadow-paper">
              <FilePlus2 className="h-5 w-5 text-primary" />
            </div>
            <h2 className="mt-4 text-[17px] font-semibold tracking-tight text-foreground">
              Open a PDF to edit
            </h2>
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              Or drop it here. It never leaves this device.
            </p>
            <div className="mt-5">
              <span className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[13px] font-semibold text-primary-foreground shadow-sm transition hover:brightness-95">
                Choose PDF
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                data-mode-pill
                onClick={() => {
                  setTool("sign");
                  choosePdf();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-[12px] font-medium text-foreground hover:border-primary/50"
              >
                <FileText className="h-3.5 w-3.5 text-primary" />
                <span>Sign</span>
              </button>
              <button
                type="button"
                data-mode-pill
                onClick={() => {
                  setTool("text");
                  choosePdf();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-[12px] font-medium text-foreground hover:border-primary/50"
              >
                <Type className="h-3.5 w-3.5 text-primary" />
                <span>Edit text</span>
              </button>
              <button
                type="button"
                data-mode-pill
                onClick={() => {
                  setTool("highlight");
                  choosePdf();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-[12px] font-medium text-foreground hover:border-primary/50"
              >
                <RotateCw className="h-3.5 w-3.5 text-primary" />
                <span>Annotate</span>
              </button>
            </div>

          </div>
        )}

        {stage === "password" && (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-paper">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-subtle">
              <Lock className="h-6 w-6 text-foreground" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-foreground">Password-protected PDF</h2>
            <p className="mt-1 truncate text-xs text-muted-foreground">{pendingPdfRef.current?.name}</p>
            <p className="mx-auto mt-2 max-w-sm text-xs text-muted-foreground">
              Enter the document password to open it. The password never leaves your device.
            </p>
            {passwordError && <p className="mt-3 text-xs font-medium text-destructive">{passwordError}</p>}
            <form
              className="mx-auto mt-4 flex max-w-sm gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void submitPassword();
              }}
            >
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Document password"
                autoFocus
                className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                aria-label="Document password"
              />
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">
                Open
              </button>
            </form>
            <button type="button" onClick={choosePdf} className="mt-4 text-xs text-muted-foreground underline">
              Choose a different file
            </button>
            <button
              type="button"
              onClick={() => {
                pendingPdfRef.current = null;
                setStage(pdfDocRef.current ? "editor" : "upload");
              }}
              className="ml-4 mt-4 text-xs text-muted-foreground underline"
            >
              Cancel
            </button>
          </div>
        )}

        {stage === "loading" && (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center shadow-paper">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-foreground" />
            <p className="mt-3 text-sm font-semibold text-foreground">{loadProgress || "Loading…"}</p>
            <div className="mx-auto mt-4 h-1.5 max-w-xs overflow-hidden rounded-full bg-surface-subtle">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-primary/60" />
            </div>
            <div className="mx-auto mt-6 max-w-md space-y-2" aria-hidden="true">
              <div className="h-24 animate-pulse rounded-xl bg-surface-subtle" />
              <div className="h-24 animate-pulse rounded-xl bg-surface-subtle" />
            </div>
          </div>
        )}
        <ToastStack toasts={toasts} />
      </div>
    );
  }

  if (stage === "processing") {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-foreground" />
        <h2 className="mt-4 text-lg font-bold text-foreground">Applying your changes…</h2>
        <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">{processingLabel}</p>
        <div className="mx-auto mt-5 h-2 max-w-xs overflow-hidden rounded-full bg-surface-subtle">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-primary/60" />
        </div>
      </div>
    );
  }

  if (stage === "done" && doneBytes) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={returnToEditor}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-subtle shadow-xs transition"
          >
            <span>← Back to Editor</span>
          </button>
          <span className="text-xs text-muted-foreground font-medium">All edits and PDF document preserved</span>
        </div>
        <ResultCard
          filename={doneName}
          pdfBytes={doneBytes}
          filesize={doneBytes.byteLength}
          notes="All edits were burned into the PDF on your device. Links, images and annotations preserved."
          downloadButtonLabel="Download Edited PDF"
          onDownload={(customName) => {
            downloadBytes(doneBytes, customName || doneName, "application/pdf");
          }}
          onReset={returnToEditor}
        />
        <div className="mt-4 text-center">
          {pdfPicker}
          <button type="button" onClick={choosePdf} className="text-xs font-medium text-muted-foreground underline hover:text-foreground">
            Edit another PDF
          </button>
        </div>
        <ToastStack toasts={toasts} />
      </div>
    );
  }

  const zoomPct = Math.round(zoom * 100);
  const openNewImage = () => {
    pendingImagePointRef.current = null;
    pendingReplaceImageRef.current = null;
    imagePickerRef.current?.click();
  };

  return (
    <div className="editor-workspace">
      {pdfPicker}
      <div className="editor-shell">
        <EditorToolbar
          fileName={fileName}
          onPreviousPage={() => goToPage(activePageIndex - 1)}
          onNextPage={() => goToPage(activePageIndex + 1)}
          tool={tool}
          onTool={(t) => {
            closeInline();
            setSelectedId(null);
            setTool(t);
          }}
          onNewImage={openNewImage}
          onNewSignature={() => setSignModalOpen(true)}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          onUndo={undo}
          onRedo={redo}
          zoomPct={zoomPct}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          onFitWidth={fitWidth}
          editCount={overlays.length + fills.length}
          busy={false}
          onDownload={handleDownload}
          onFindReplace={() => setFindReplaceOpen(true)}
          onDeletePage={deletePage}
          onRotatePage={rotateActivePage}
          onInsertBlank={() => insertBlankAfterActive()}
          currentPageNum={activePageIndex + 1}
          totalPages={pages.length}
          showThumbnails={showThumbnails}
          onToggleThumbnails={() => setShowThumbnails((v) => !v)}
          onOpenPdf={choosePdf}
        />

        <EditorContextBar
          tool={tool}
          onTool={(t) => {
            closeInline();
            setSelectedId(null);
            setTool(t);
          }}
          inlineValue={inlineValue}
          onPatchInline={patchInline}
          onCloseInline={closeInline}
          onDeleteInline={deleteInline}
          onDuplicateInline={duplicateEditingLine}
          selectedOverlay={selectedOverlay}
          onClearSelected={() => setSelectedId(null)}
          onPatchSelected={(patch) => {
            if (selectedId) {
              ensureTransient();
              patchOverlay(selectedId, patch);
            }
          }}
          onCommitSelected={endTransient}
          onDeleteSelected={() => {
            if (selectedId) deleteOverlay(selectedId);
          }}
          onEditTextOverlay={(id) => {
            const ov = overlays.find((o) => o.id === id);
            if (ov?.kind === "edit") {
              const block = findBlock(ov.blockId);
              if (block) startEdit(ov.pageKey, block, ov.bgHex);
            }
          }}
          strokeHex={strokeHex}
          setStrokeHex={setStrokeHex}
          fillHex={fillHex}
          setFillHex={setFillHex}
          strokeW={strokeW}
          setStrokeW={setStrokeW}
          annotHex={annotHex}
          setAnnotHex={setAnnotHex}
          whiteoutHex={whiteoutHex}
          setWhiteoutHex={setWhiteoutHex}
          existingFields={existingFields}
          fills={fills}
          setFillValue={setFillValue}
        />

        {armedSign && (
          <div className="flex items-center justify-center gap-2 border-b border-border bg-primary/5 px-4 py-1.5 text-[11px] font-medium text-foreground">
            <span>Signature ready — click anywhere on a page to place it.</span>
            <button type="button" className="font-semibold text-primary underline" onClick={() => setArmedSign(null)}>
              Cancel
            </button>
          </div>
        )}

        <div className="editor-main">
          {/* Left collapsible page thumbnail rail */}
          {showThumbnails && pages.length > 0 && (
            <aside className="editor-thumb-rail" aria-label="Page thumbnails">
              {pages.map((p, idx) => (
                <Thumb
                  key={p.key}
                  page={p}
                  index={idx}
                  active={idx === activePageIndex}
                  pdfDocRef={pdfDocRef}
                  onActivate={() => goToPage(idx)}
                  onRotate={() => {
                    setActivePageKey(p.key);
                    commit((s) => ({
                      ...s,
                      pages: s.pages.map((x) =>
                        x.key === p.key ? { ...x, rotateDelta: (x.rotateDelta + 90) % 360 } : x
                      ),
                    }));
                  }}
                  onDelete={() => {
                    if (pages.length <= 1) {
                      pushToast("error", "A document needs at least one page.");
                      return;
                    }
                    commit((s) => ({
                      ...s,
                      pages: s.pages.filter((x) => x.key !== p.key),
                      overlays: s.overlays.filter((o) => o.pageKey !== p.key),
                    }));
                  }}
                  onMove={movePage}
                />
              ))}
            </aside>
          )}

          {/* Center scrollable PDF canvas + floating dock + floating zoom */}
          <div className="editor-canvas-area">
            <div
              ref={scrollRef}
              className="editor-canvas-scroll"
              style={{ touchAction: "pan-x pan-y" }}
            >
              {scannedNotice(pages, scannedSrcPages) && (
                <div className="mx-auto mb-4 flex max-w-2xl items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div className="leading-relaxed">
                    <span className="mb-0.5 block font-bold">No editable text found on some pages</span>
                    Those pages look scanned (image-only) — you can still add text, whiteout and sign.
                  </div>
                </div>
              )}
              <div className="editor-pages space-y-8 pb-24">
                {pages.map((p, idx) => (
                  <div key={p.key} className="flex flex-col items-center">
                    <PageView
                      page={p}
                      pageNumber={idx + 1}
                      zoom={zoom}
                      pdfDocRef={pdfDocRef}
                      blocks={p.src.kind === "orig" ? blocksBySrc[p.src.index] : []}
                      blocksLoading={p.src.kind === "orig" ? !!blocksLoadingSrc[p.src.index] : false}
                      existingImages={p.src.kind === "orig" ? existingImagesBySrc[p.src.index] : []}
                      overlays={overlays.filter((o) => o.pageKey === p.key)}
                      tool={tool}
                      selectedId={selectedId}
                      editingBlockId={editing?.pageKey === p.key ? editing.blockId : null}
                      inlineValue={editing?.pageKey === p.key ? inlineValue : null}
                      inlineBg={inlineBg}
                      fallbackNotice={fallbackNotice}
                      onEnsureBlocks={ensureBlocks}
                      onRegisterCanvas={(key, canvas) => {
                        if (canvas) canvasByPageRef.current.set(key, canvas);
                        else canvasByPageRef.current.delete(key);
                      }}
                      onBlockClick={(pageKey, block, bgHex, textHex) => {
                        setActivePageKey(pageKey);
                        setTool("text");
                        startEdit(pageKey, block, bgHex, textHex);
                      }}
                      onPageClick={pageClick}
                      onCommitRect={commitRect}
                      onCommitDraw={commitDraw}
                      onCreateAnnot={createAnnot}
                      onSelectOverlay={setSelectedId}
                      onActivatePage={setActivePageKey}
                      onTransientStart={ensureTransient}
                      onOverlayPatch={patchOverlay}
                      onTransientEnd={endTransient}
                      onPatchInline={patchInline}
                      onMoveInline={moveInline}
                      onResizeInlineWidth={resizeInlineWidth}
                      onDeleteInline={deleteInline}
                      onDuplicateInline={duplicateEditingLine}
                      onLinkInline={() => {
                        setLinkDraft({
                          pageKey: p.key,
                          rect: { x: 50, y: 50, w: 120, h: 25 },
                        });
                      }}
                      onCloseInline={closeInline}
                      onRemoveExistingImage={(img) => removeExistingImage(p.key, img)}
                      onReplaceExistingImage={(img) => replaceExistingImage(p.key, img)}
                      onDuplicateOverlay={duplicateOverlay}
                      onDeleteOverlay={deleteOverlay}
                      onDeletePage={() => {
                        if (pages.length <= 1) {
                          pushToast("error", "A document needs at least one page.");
                          return;
                        }
                        setActivePageKey(p.key);
                        commit((s) => ({
                          ...s,
                          pages: s.pages.filter((x) => x.key !== p.key),
                          overlays: s.overlays.filter((o) => o.pageKey !== p.key),
                        }));
                      }}
                      onZoomIn={zoomIn}
                      onZoomOut={zoomOut}
                      onRotatePage={(delta = 90) => {
                        setActivePageKey(p.key);
                        commit((s) => ({
                          ...s,
                          pages: s.pages.map((x) => (x.key === p.key ? { ...x, rotateDelta: (x.rotateDelta + delta + 360) % 360 } : x)),
                        }));
                      }}
                      onInsertBlank={() => {
                        setActivePageKey(p.key);
                        insertBlankAfterActive(p.key);
                      }}
                      annotColor={annotHex}
                    />
                    <p className="mt-2 text-center text-[11px] text-muted-foreground">
                      Page {idx + 1}
                      {p.src.kind === "blank" ? " · blank" : ""}
                      {(p.srcRotation + p.rotateDelta) % 360 !== 0 ? ` · ${(p.srcRotation + p.rotateDelta) % 360}°` : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <EditorFloatingDock
              tool={tool}
              onTool={(t) => {
                closeInline();
                setSelectedId(null);
                setTool(t);
              }}
              onNewImage={openNewImage}
              onNewSignature={() => setSignModalOpen(true)}
              zoomPct={zoomPct}
              onZoomIn={zoomIn}
              onZoomOut={zoomOut}
              onFitWidth={fitWidth}
            />
          </div>
        </div>
      </div>

      <input
        ref={imagePickerRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          void handleImageFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <FindReplaceModal
        open={findReplaceOpen}
        onClose={() => setFindReplaceOpen(false)}
        onApply={handleFindReplace}
      />
      <SignatureModal
        open={signModalOpen}
        onClose={() => setSignModalOpen(false)}
        onPlace={(sig) => {
          setSignModalOpen(false);
          setArmedSign(sig);
          setTool("sign");
          pushToast("info", "Signature ready — click anywhere on a page to place it.");
        }}
      />

      {linkDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setLinkDraft(null)}>
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-paper-elevated" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Create link">
            <h3 className="text-sm font-bold text-foreground">Create link</h3>
            <label className="mt-3 block text-[11px] font-medium text-muted-foreground">
              Destination URL
              <input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </label>
            <div className="my-2 text-center text-[11px] text-muted-foreground">— or —</div>
            <label className="block text-[11px] font-medium text-muted-foreground">
              Internal page
              <select
                value={linkDest}
                onChange={(e) => setLinkDest(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-2 py-2 text-xs text-foreground"
              >
                <option value="">None (use URL)</option>
                {pages.map((p, i) => (
                  <option key={p.key} value={p.key}>Page {i + 1}</option>
                ))}
              </select>
            </label>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setLinkDraft(null)} className="flex-1 rounded-lg border border-border py-2 text-xs font-medium text-foreground">
                Cancel
              </button>
              <button type="button" onClick={commitLinkDraft} className="flex-1 rounded-lg bg-primary py-2 text-xs font-semibold text-primary-foreground">
                Create link
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} />
    </div>
  );
}

/* ================= thumbnails ================= */

function Thumb({
  page,
  index,
  active,
  pdfDocRef,
  onActivate,
  onRotate,
  onDelete,
  onMove,
}: {
  page: EditorPage;
  index: number;
  active: boolean;
  pdfDocRef: React.MutableRefObject<any>;
  onActivate: () => void;
  onRotate: () => void;
  onDelete: () => void;
  onMove: (from: number, to: number) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    (async () => {
      try {
        if (page.src.kind === "blank") {
          canvas.width = 120;
          canvas.height = Math.round(120 * (page.height / Math.max(1, page.width)));
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          return;
        }
        const doc = pdfDocRef.current;
        if (!doc) return;
        const pg = await doc.getPage(page.src.index + 1);
        if (cancelled) return;
        const vp = pg.getViewport({ scale: 0.32 });
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          await pg.render({ canvasContext: ctx, viewport: vp }).promise;
        }
        try {
          await pg.cleanup?.();
        } catch {
          /* ignore */
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, page, pdfDocRef]);

  const rot = (page.srcRotation + page.rotateDelta) % 360;

  return (
    <div
      ref={ref}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", String(index));
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const from = Number(e.dataTransfer.getData("text/plain"));
        if (!Number.isNaN(from)) onMove(from, index);
      }}
      onClick={onActivate}
      className={`group relative w-24 shrink-0 cursor-pointer rounded-xl border p-1.5 transition lg:w-full ${
        active ? "border-foreground bg-surface ring-2 ring-foreground/30" : "border-border bg-surface hover:border-foreground/40"
      }`}
      title={`Go to page ${index + 1} (drag to reorder)`}
    >
      <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-surface-subtle">
        <canvas ref={canvasRef} className="max-h-full max-w-full bg-white" />
      </div>
      <div className="mt-1 flex items-center justify-between px-0.5 text-[10px] text-muted-foreground">
        <span className="font-medium">p.{index + 1}</span>
        {rot !== 0 && <span className="font-mono">{rot}°</span>}
      </div>
      <div className="absolute right-2 top-2 hidden gap-1 group-hover:flex">
        <button
          type="button"
          title={`Rotate page ${index + 1}`}
          aria-label={`Rotate page ${index + 1}`}
          onClick={(e) => {
            e.stopPropagation();
            onRotate();
          }}
          className="rounded-md border border-border bg-surface p-1 text-muted-foreground shadow hover:text-foreground"
        >
          <RotateCw className="h-3 w-3" />
        </button>
        <button
          type="button"
          title={`Delete page ${index + 1}`}
          aria-label={`Delete page ${index + 1}`}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="rounded-md border border-border bg-surface p-1 text-muted-foreground shadow hover:text-destructive"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

/* ================= properties panel ================= */

const TOOL_HINTS: Record<string, string> = {
  select: "Click any text to edit it in place, or click an overlay object to select it. Drag to move, use the corner handle to resize. Delete key removes it.",
  text: "Click any text on the page to edit it in place — same position, font, size and color. Hover to preview editable blocks.",
  addText: "Click anywhere on a page to drop a new text box.",
  whiteout: "Drag a rectangle over anything you want covered. It is burned into the page on download.",
  image: "Click a page, pick a PNG/JPG, then drag and resize (aspect locked).",
  sign: "Click a page to create or pick a signature, then click again to place it.",
  link: "Drag a rectangle, then set a URL or an internal page.",
  highlight: "Select text on the page to highlight it.",
  underline: "Select text on the page to underline it.",
  strike: "Select text on the page to strike through.",
  draw: "Drag on a page to draw freehand.",
  rect: "Drag on a page to draw a rectangle.",
  ellipse: "Drag on a page to draw an ellipse.",
  line: "Drag on a page to draw a line.",
  arrow: "Drag on a page to draw an arrow.",
  formText: "Drag on a page to place a fillable text field.",
  formCheck: "Click or drag on a page to place a checkbox.",
  formRadio: "Click or drag on a page to place a radio button.",
};

function PropsPanel(props: {
  selected: Overlay | null;
  tool: EditorToolId;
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
  onPatchSelected: (patch: Partial<Overlay>) => void;
  onCommitSelected: () => void;
  onDeleteSelected: () => void;
  onEditTextOverlay: (ovId: string) => void;
}) {
  const sel = props.selected;
  return (
    <aside className="space-y-4 lg:sticky lg:top-32 lg:max-h-[calc(100vh-160px)] lg:overflow-y-auto" aria-label="Properties">
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-paper">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {sel ? "Selected Object" : "Text & Tool Controls"}
        </h3>
        {!sel && (
          <div className="mt-2 space-y-2.5">
            <div className="rounded-xl border border-blue-500/20 bg-blue-50/50 dark:bg-blue-950/20 p-3 text-xs text-blue-900 dark:text-blue-200">
              <span className="font-semibold block mb-1">Click Any Text to Edit</span>
              <p className="text-[11px] leading-relaxed text-blue-800/80 dark:text-blue-300/80">
                Move your cursor over any word or paragraph on the page. A blue highlight will appear — click it to edit the text with the same font, size, and color.
              </p>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {TOOL_HINTS[props.tool] ?? ""}
            </p>
          </div>
        )}
        {sel?.kind === "text" || sel?.kind === "edit" ? (
          <SelectedTextControls
            overlay={sel}
            onPatch={props.onPatchSelected}
            onCommit={props.onCommitSelected}
            onDelete={props.onDeleteSelected}
            onEdit={sel.kind === "edit" ? () => props.onEditTextOverlay(sel.id) : undefined}
          />
        ) : sel ? (
          <SelectedGenericControls
            overlay={sel}
            onPatch={props.onPatchSelected}
            onCommit={props.onCommitSelected}
            onDelete={props.onDeleteSelected}
          />
        ) : (
          <ToolSettingsControls
            tool={props.tool}
            strokeHex={props.strokeHex}
            setStrokeHex={props.setStrokeHex}
            fillHex={props.fillHex}
            setFillHex={props.setFillHex}
            strokeW={props.strokeW}
            setStrokeW={props.setStrokeW}
            annotHex={props.annotHex}
            setAnnotHex={props.setAnnotHex}
            whiteoutHex={props.whiteoutHex}
            setWhiteoutHex={props.setWhiteoutHex}
          />
        )}
      </div>

      {props.existingFields.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-paper">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Fill Form Fields ({props.existingFields.length})
          </h3>
          <div className="mt-2 max-h-56 space-y-2 overflow-y-auto">
            {props.existingFields.map((f: ExistingFormField) => (
              <ExistingFieldRow key={f.name} field={f} fills={props.fills} setFillValue={props.setFillValue} />
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-surface p-4 shadow-paper">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Your file stays on your device</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          Keyboard shortcuts: Del delete,
          arrows nudge, Ctrl+Z/Y undo/redo, Ctrl+C/V copy/paste.
        </p>
      </div>
    </aside>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-[11px] font-medium text-muted-foreground">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-lg border border-border bg-surface px-2 py-1.5 text-xs text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring";

function SelectedTextControls({
  overlay,
  onPatch,
  onCommit,
  onDelete,
  onEdit,
}: {
  overlay: { kind: string } & Record<string, any>;
  onPatch: (p: Partial<Overlay>) => void;
  onCommit: () => void;
  onDelete: () => void;
  onEdit?: () => void;
}) {
  return (
    <div className="mt-2 space-y-2.5" onBlur={onCommit}>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="w-full rounded-lg bg-primary py-1.5 text-xs font-semibold text-primary-foreground"
        >
          Edit text in place
        </button>
      )}
      <Row label="Text">
        <textarea
          rows={3}
          value={overlay.text ?? ""}
          onChange={(e) => onPatch({ text: e.target.value } as any)}
          className={inputCls}
        />
      </Row>
      <div className="grid grid-cols-2 gap-2">
        <Row label="Size (pt)">
          <input
            type="number"
            min={6}
            max={144}
            value={overlay.fontSize ?? 12}
            onChange={(e) => onPatch({ fontSize: Math.max(6, Number(e.target.value) || 12) } as any)}
            className={inputCls}
          />
        </Row>
        <Row label="Color">
          <input
            type="color"
            value={overlay.colorHex ?? "#000000"}
            onChange={(e) => onPatch({ colorHex: e.target.value } as any)}
            className="h-8 w-full cursor-pointer rounded-lg border border-border bg-transparent"
          />
        </Row>
      </div>
      <div className="flex gap-1">
        {(
          [
            ["bold", "B", overlay.bold],
            ["italic", "I", overlay.italic],
            ["underline", "U", overlay.underline],
          ] as const
        ).map(([key, label, active]) => (
          <button
            key={key}
            type="button"
            aria-pressed={!!active}
            onClick={() => onPatch({ [key]: !active } as any)}
            className={`flex-1 rounded-lg border py-1 text-xs font-bold ${active ? "border-foreground bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex gap-1">
        {(
          [
            ["left", "Left"],
            ["center", "Center"],
            ["right", "Right"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={overlay.align === key}
            onClick={() => onPatch({ align: key } as any)}
            className={`flex-1 rounded-lg border py-1 text-[11px] ${overlay.align === key ? "border-foreground bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          onCommit();
          onDelete();
        }}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-border py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10"
      >
        <Trash2 className="h-3.5 w-3.5" />
        <span>Delete</span>
      </button>
    </div>
  );
}

function SelectedGenericControls({
  overlay,
  onPatch,
  onCommit,
  onDelete,
}: {
  overlay: Overlay;
  onPatch: (p: Partial<Overlay>) => void;
  onCommit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="mt-2 space-y-2.5" onBlur={onCommit}>
      {(overlay.kind === "shape" || overlay.kind === "draw" || overlay.kind === "annot") && (
        <Row label="Color">
          <input
            type="color"
            value={(overlay as any).strokeHex ?? (overlay as any).colorHex ?? "#000000"}
            onChange={(e) =>
              onPatch(
                (overlay.kind === "annot" ? { colorHex: e.target.value } : { strokeHex: e.target.value }) as any
              )
            }
            className="h-8 w-full cursor-pointer rounded-lg border border-border bg-transparent"
          />
        </Row>
      )}
      {overlay.kind === "whiteout" && (
        <Row label="Cover color">
          <input
            type="color"
            value={overlay.colorHex}
            onChange={(e) => onPatch({ colorHex: e.target.value } as any)}
            className="h-8 w-full cursor-pointer rounded-lg border border-border bg-transparent"
          />
        </Row>
      )}
      {(overlay.kind === "shape" || overlay.kind === "draw") && (
        <Row label={`Stroke width (${(overlay as any).strokeW ?? 2} pt)`}>
          <input
            type="range"
            min={1}
            max={12}
            value={(overlay as any).strokeW ?? 2}
            onChange={(e) => onPatch({ strokeW: Number(e.target.value) } as any)}
            className="w-full"
          />
        </Row>
      )}
      {overlay.kind === "link" && (
        <Row label="URL">
          <input
            value={overlay.url}
            onChange={(e) => onPatch({ url: e.target.value } as any)}
            placeholder="https://…"
            className={inputCls}
          />
        </Row>
      )}
      {overlay.kind === "form" && (
        <>
          <Row label="Field name">
            <input
              value={overlay.name}
              onChange={(e) => onPatch({ name: e.target.value } as any)}
              className={inputCls}
            />
          </Row>
          {overlay.fieldType === "text" && (
            <Row label="Default value">
              <input
                value={overlay.value}
                onChange={(e) => onPatch({ value: e.target.value } as any)}
                className={inputCls}
              />
            </Row>
          )}
          {overlay.fieldType === "check" && (
            <button
              type="button"
              onClick={() => onPatch({ value: overlay.value === "true" ? "false" : "true" } as any)}
              className="flex w-full items-center gap-2 rounded-lg border border-border px-2 py-1.5 text-xs text-foreground"
            >
              <span className={`flex h-4 w-4 items-center justify-center rounded border ${overlay.value === "true" ? "bg-primary text-primary-foreground" : "border-border"}`}>
                {overlay.value === "true" && <Check className="h-3 w-3" />}
              </span>
              <span>{overlay.value === "true" ? "Checked" : "Unchecked"}</span>
            </button>
          )}
        </>
      )}
      {(overlay.kind === "image" || overlay.kind === "sign") && (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Drag to move. Use the corner handle to resize (aspect ratio locked).
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          onCommit();
          onDelete();
        }}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-border py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10"
      >
        <Trash2 className="h-3.5 w-3.5" />
        <span>Delete</span>
      </button>
    </div>
  );
}

function ToolSettingsControls(props: {
  tool: EditorToolId;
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
}) {
  const t = props.tool;
  if (t === "whiteout") {
    return (
      <div className="mt-2">
        <Row label="Cover color">
          <input type="color" value={props.whiteoutHex} onChange={(e) => props.setWhiteoutHex(e.target.value)} className="h-8 w-full cursor-pointer rounded-lg border border-border bg-transparent" />
        </Row>
      </div>
    );
  }
  if (t === "highlight" || t === "underline" || t === "strike") {
    return (
      <div className="mt-2">
        <Row label={t === "highlight" ? "Highlight color" : "Line color"}>
          <input type="color" value={props.annotHex} onChange={(e) => props.setAnnotHex(e.target.value)} className="h-8 w-full cursor-pointer rounded-lg border border-border bg-transparent" />
        </Row>

      </div>
    );
  }
  if (t === "rect" || t === "ellipse" || t === "line" || t === "arrow" || t === "draw") {
    return (
      <div className="mt-2 space-y-2.5">
        <Row label="Stroke color">
          <input type="color" value={props.strokeHex} onChange={(e) => props.setStrokeHex(e.target.value)} className="h-8 w-full cursor-pointer rounded-lg border border-border bg-transparent" />
        </Row>
        {(t === "rect" || t === "ellipse") && (
          <Row label="Fill (optional)">
            <div className="flex items-center gap-2">
              <input type="color" value={props.fillHex ?? "#ffffff"} onChange={(e) => props.setFillHex(e.target.value)} className="h-8 w-full cursor-pointer rounded-lg border border-border bg-transparent disabled:opacity-30" disabled={!props.fillHex} />
              <button
                type="button"
                onClick={() => props.setFillHex(props.fillHex ? null : "#ffffff")}
                className="shrink-0 rounded-lg border border-border px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
              >
                {props.fillHex ? "None" : "Fill"}
              </button>
            </div>
          </Row>
        )}
        <Row label={`Stroke width (${props.strokeW} pt)`}>
          <input type="range" min={1} max={12} value={props.strokeW} onChange={(e) => props.setStrokeW(Number(e.target.value))} className="w-full" />
        </Row>
      </div>
    );
  }
  return null;
}

function ExistingFieldRow({
  field,
  fills,
  setFillValue,
}: {
  field: ExistingFormField;
  fills: FormFill[];
  setFillValue: (name: string, value: string) => void;
}) {
  const current = fills.find((f) => f.name === field.name)?.value ?? field.value ?? "";
  const shortType =
    field.type === "PDFTextField" ? "text" : field.type === "PDFCheckBox" ? "checkbox" : field.type === "PDFRadioGroup" ? "radio" : "other";
  if (shortType === "checkbox") {
    const on = current === "true";
    return (
      <button
        type="button"
        onClick={() => setFillValue(field.name, on ? "false" : "true")}
        className="flex w-full items-center gap-2 rounded-lg border border-border px-2 py-1.5 text-left text-xs text-foreground hover:bg-surface-subtle"
        title={field.name}
      >
        <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${on ? "bg-primary text-primary-foreground" : "border-border"}`}>
          {on && <Check className="h-3 w-3" />}
        </span>
        <span className="truncate">{field.name}</span>
      </button>
    );
  }
  return (
    <label className="block text-[11px] text-muted-foreground" title={`${field.name} (${field.type})`}>
      <span className="mb-0.5 block truncate font-medium">{field.name}</span>
      <input
        defaultValue={current}
        key={`${field.name}:${current === "" ? "e" : "f"}-init`}
        onBlur={(e) => {
          if (e.target.value !== current) setFillValue(field.name, e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        placeholder={shortType === "radio" ? "Option name…" : "Type value…"}
        className={inputCls}
      />
    </label>
  );
}

/* ================= misc ================= */

function scannedNotice(pages: EditorPage[], scanned: Record<number, boolean>): boolean {
  return pages.some((p) => p.src.kind === "orig" && scanned[p.src.index]);
}

function ToastStack({ toasts }: { toasts: Toast[] }) {
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-72 flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-2 rounded-xl border p-3 text-xs shadow-paper-elevated ${
            t.kind === "error"
              ? "border-destructive/30 bg-surface text-destructive"
              : t.kind === "success"
                ? "border-border bg-surface text-foreground"
                : "border-border bg-surface text-foreground"
          }`}
        >
          {t.kind === "error" ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <Check className="mt-0.5 h-4 w-4 shrink-0" />}
          <span className="leading-relaxed">{t.text}</span>
        </div>
      ))}
    </div>
  );
}
