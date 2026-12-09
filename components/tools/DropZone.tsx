"use client";

import { useState, useRef, useEffect, DragEvent, ChangeEvent } from "react";
import { UploadCloud, AlertCircle, FileText, ArrowRight } from "lucide-react";
import { validateSelection } from "@/lib/files/validate-selection";
import { addRecentFile } from "@/lib/storage";
import { PDF_TOOLS } from "@/lib/tools-data";
import { getActiveDocument } from "@/lib/active-document";
import { formatFileSize } from "@/lib/utils";

interface DropZoneProps {
  accept?: string;
  multiple?: boolean;
  maxSizeBytes?: number;
  onFilesSelected: (files: File[]) => void;
  title?: string;
  subtitle?: string;
  disabled?: boolean;
  selectionError?: string | null;
}

export function DropZone({
  accept = ".pdf",
  multiple = false,
  maxSizeBytes = 150 * 1024 * 1024,
  onFilesSelected,
  title = "Drop your files here",
  subtitle = "or browse files",
  disabled = false,
  selectionError,
}: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeDocFile, setActiveDocFile] = useState<{ name: string; size: number; pageCount: number; file?: File } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const readingRef = useRef(false);
  const [reading, setReading] = useState(false);

  // Check for preloaded active document from homepage
  useEffect(() => {
    const doc = getActiveDocument();
    if (doc && accept.includes(".pdf")) {
      setActiveDocFile({
        name: doc.name,
        size: doc.size,
        pageCount: doc.pageCount,
        file: doc.file,
      });
    } else {
      setActiveDocFile(null);
    }
  }, [accept]);

  const handleUseActiveDoc = () => {
    if (disabled) return;
    const doc = getActiveDocument();
    if (doc) {
      if (doc.file) {
        validateAndHandleFiles([doc.file]);
      } else {
        // Construct File from in-memory Uint8Array bytes
        const blob = new Blob([doc.bytes.slice().buffer as ArrayBuffer], { type: "application/pdf" });
        const fileObj = new File([blob], doc.name, { type: "application/pdf" });
        validateAndHandleFiles([fileObj]);
      }
    }
  };

  const validateAndHandleFiles = async (fileList: FileList | readonly File[] | null) => {
    if (disabled || readingRef.current || !fileList?.length) return;
    const files = Array.from(fileList);
    readingRef.current = true;
    setReading(true);
    setErrorMessage(null);
    try {
      await validateSelection(files, accept, multiple, maxSizeBytes);
      await onFilesSelected(files);
      const tool = PDF_TOOLS.find(item => item.href === window.location.pathname);
      for (const file of files) {
        addRecentFile({ name: file.name, size: file.size, toolId: tool?.id ?? "custom", toolName: tool?.name ?? "EditMyPDF Tool" });
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not read the selected files. Please try again.");
    } finally {
      readingRef.current = false;
      setReading(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (disabled) return;
    setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled) return;
    validateAndHandleFiles(e.dataTransfer.files);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    validateAndHandleFiles(e.target.files);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="w-full space-y-4">
      {/* 1-Click Shortcut to use active preloaded document if available */}
      {activeDocFile && !multiple && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-primary/30 bg-accent/5 p-4 transition">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Loaded Document
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  {activeDocFile.pageCount} pages · {formatFileSize(activeDocFile.size)}
                </span>
              </div>
              <p translate="no" className="text-xs sm:text-sm font-bold text-foreground truncate max-w-sm">
                {activeDocFile.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleUseActiveDoc}
            disabled={disabled || reading}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-paper hover:opacity-90 transition self-start sm:self-center shrink-0"
          >
            <span>Use this document</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}


      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        role="button"
        tabIndex={disabled || reading ? -1 : 0}
        aria-disabled={disabled || reading}
        onKeyDown={e => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); if (!disabled && !reading) inputRef.current?.click(); } }}
        onClick={e => { if (e.target !== inputRef.current && !disabled && !reading) inputRef.current?.click(); }}
        className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed p-6 sm:p-10 text-center transition duration-150 ${
          isDragOver
            ? "border-primary bg-primary/5 ring-4 ring-primary/10"
            : "border-border bg-surface-subtle/30 hover:border-primary/45 hover:bg-surface-subtle/70"
        } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
      >
        <input
          aria-label={title}
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleInputChange}
          disabled={disabled || reading}
          className="hidden"
        />

        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-muted-foreground transition group-hover:border-primary/40 group-hover:text-primary shadow-paper">
          <UploadCloud className="h-5 w-5" />
        </div>

        <div className="mt-4 text-center">
          <p className="text-[15px] font-semibold text-foreground">{title}</p>
          <p className="mt-1 text-[13px] text-muted-foreground">{subtitle}</p>
        </div>

        <p role="status" className="mt-3 text-[11.5px] text-muted-foreground">
          {reading ? "Reading selection…" : <>
            <span>{multiple ? "Choose files" : "Choose a file"}</span>
            {" · "}{Math.round(maxSizeBytes / 1048576)}{" "}<span>MB per selection</span>
          </>}
        </p>
      </div>

      {(errorMessage || selectionError) && (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive font-medium">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
          <span role="alert">{errorMessage || selectionError}</span>
        </div>
      )}
    </div>
  );
}
