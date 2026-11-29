"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FilePenLine, Loader2, Search, Upload } from "lucide-react";
import { setActiveDocument } from "@/lib/active-document";
import { SearchModal } from "@/components/modals/SearchModal";

export function HomeHero() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function openInEditor(file?: File) {
    if (!file || busy) return;
    setError("");
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
      setError("Choose a PDF file to start editing.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("The editor supports PDFs up to 50 MB. Try Compress PDF for larger files.");
      return;
    }
    setBusy(true);
    try {
      setActiveDocument({
        name: file.name,
        size: file.size,
        bytes: new Uint8Array(await file.arrayBuffer()),
        pageCount: 0,
        file,
      });
      router.push("/edit-pdf");
    } catch {
      setError("Could not open this file. Please select it again.");
      setBusy(false);
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        // Handled globally in AppShell; keep local trigger clean
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section className="pt-2 sm:pt-4">
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_280px] gap-8 xl:gap-x-12 items-start">
        {/* Left Hero Copy + Command Search */}
        <div className="max-w-[680px]">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <span className="status-dot" />
            <span>100% Local · Zero Upload</span>
          </div>

          <h1 className="mt-4 text-[34px] sm:text-[48px] font-semibold leading-[1.05] tracking-[-0.04em] text-balance text-foreground">
            Less PDF hassle.{" "}
            <span className="text-primary">More getting done.</span>
          </h1>

          <p className="mt-4 text-[14.5px] sm:text-[15.5px] leading-relaxed text-muted-foreground">
            73 browser-powered PDF tools that run directly on your device.{" "}
            <strong className="font-semibold text-foreground">
              100% free, no watermark, no sign-up required.
            </strong>
          </p>

          {/* Prominent h-14 Search Trigger */}
          <div className="mt-7">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-14 w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 text-left text-[14px] text-muted-foreground surface-card-shadow transition hover:border-primary/45 hover:text-foreground"
            >
              <span className="flex items-center gap-3 min-w-0">
                <Search className="h-4.5 w-4.5 shrink-0 text-primary" />
                <span className="truncate">Search 73 tools — merge, edit text, split, redact, GST…</span>
              </span>
              <kbd className="hidden sm:inline-flex h-6 items-center rounded-md border border-border bg-surface-subtle px-2 text-[11px] font-medium text-muted-foreground shrink-0">
                Ctrl K
              </kbd>
            </button>
          </div>
        </div>

        {/* Right Compact Drop-to-Edit Card */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void openInEditor(e.dataTransfer.files[0]);
          }}
          className={`rounded-2xl border border-dashed p-5 text-center transition ${
            dragging
              ? "border-primary bg-primary/5"
              : "border-border bg-surface surface-card-shadow hover:border-primary/40"
          }`}
        >
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-subtle text-primary">
            <FilePenLine className="h-5 w-5" />
          </div>
          <p className="mt-3 text-[13.5px] font-semibold text-foreground">
            Quick Open in PDF Editor
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Drop any PDF here or browse
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="primary-button w-full text-[13px]"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              <span>{busy ? "Opening…" : "Choose PDF"}</span>
            </button>
            <Link
              href="/edit-pdf"
              className="text-[11.5px] font-medium text-muted-foreground hover:text-primary transition"
            >
              Open empty workspace →
            </Link>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              void openInEditor(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {error && (
            <p role="alert" className="mt-2 text-[11.5px] text-destructive">
              {error}
            </p>
          )}
        </div>
      </div>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </section>
  );
}
