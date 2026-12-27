"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Star, ArrowRight, RotateCcw } from "lucide-react";
import { PDF_TOOLS } from "@/lib/tools-data";
import {
  DEFAULT_STARRED_TOOL_IDS,
  getStarredToolIds,
  toggleStarredToolId,
} from "@/lib/storage";
import { ToolCard } from "@/components/home/ToolCard";

export default function StarredToolsPage() {
  const [starredIds, setStarredIds] = useState<string[]>(DEFAULT_STARRED_TOOL_IDS);

  useEffect(() => {
    const sync = () => setStarredIds(getStarredToolIds());
    sync();
    window.addEventListener("editmypdf_starred_updated", sync);
    return () => window.removeEventListener("editmypdf_starred_updated", sync);
  }, []);

  const starredTools = starredIds
    .map((id) => PDF_TOOLS.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const handleClearAll = () => {
    for (const id of [...starredIds]) {
      toggleStarredToolId(id);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 sm:px-8 py-6 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-[32px] font-semibold tracking-[-0.03em] text-foreground">
            Starred Tools
          </h1>
          <p className="mt-1.5 text-[14px] text-muted-foreground">
            Quick access to your pinned PDF utilities. Stored locally in your browser.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {starredTools.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear all</span>
            </button>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition hover:brightness-95"
          >
            <span>Browse all tools</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {starredTools.length > 0 ? (
        <div className="mt-8 grid gap-x-4 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
          {starredTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      ) : (
        <div className="mt-12 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-subtle text-muted-foreground">
            <Star className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-foreground">No starred tools yet</h2>
          <p className="mt-1.5 text-sm text-muted-foreground max-w-md mx-auto">
            Click the star icon on any tool card or in the top bar while using a tool to pin it here.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground"
          >
            Explore {PDF_TOOLS.length} PDF tools
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
