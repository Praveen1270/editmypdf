"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import {
  MAIN_PDF_TOOLS,
  PDF_TOOLS,
  SIDEBAR_CATEGORIES,
  SidebarCategoryId,
  getSidebarCategoryLabel,
} from "@/lib/tools-data";
import { getToolIcon } from "@/lib/tool-icons";
import { ToolCard } from "./ToolCard";

const QUICK_START_IDS = [
  "edit-pdf",
  "sign-pdf",
  "merge",
  "compress",
  "split",
  "pdf-to-word",
  "images-to-pdf",
  "scan-to-pdf",
];

export function ToolDirectory() {
  const [selectedCategory, setSelectedCategory] = useState<SidebarCategoryId | "all">("all");
  const [query, setQuery] = useState("");

  const quickStartTools = useMemo(
    () =>
      QUICK_START_IDS.map((id) => MAIN_PDF_TOOLS.find((t) => t.id === id)).filter(
        (t): t is NonNullable<typeof t> => Boolean(t)
      ),
    []
  );

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = q ? PDF_TOOLS : MAIN_PDF_TOOLS;
    return pool.filter((t) => {
      const catMatch = selectedCategory === "all" || t.sidebarCategory === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return `${t.name} ${t.shortDesc} ${t.description} ${getSidebarCategoryLabel(t.sidebarCategory)} ${t.keywords.join(" ")}`
        .toLowerCase()
        .includes(q);
    });
  }, [selectedCategory, query]);

  const groups = useMemo(() => {
    return SIDEBAR_CATEGORIES.map((cat) => ({
      ...cat,
      tools: filteredTools.filter((t) => t.sidebarCategory === cat.id),
    })).filter((g) => g.tools.length > 0);
  }, [filteredTools]);

  return (
    <div id="tools" className="scroll-mt-8">
      {/* Start With 8 Quick-Start Cards */}
      <section aria-labelledby="quick-start-heading" className="mt-10 sm:mt-12">
        <h2
          id="quick-start-heading"
          className="text-[13px] font-medium text-muted-foreground mb-3"
        >
          Start with
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quickStartTools.map((tool, index) => {
            const Icon = getToolIcon(tool.iconName);
            const isPrimaryHeroCard = index === 0;
            return (
              <Link
                key={tool.id}
                href={tool.href}
                className={`flex min-h-[116px] sm:min-h-[144px] flex-col justify-between rounded-2xl border p-4 sm:p-5 transition ${
                  isPrimaryHeroCard
                    ? "border-transparent bg-primary text-primary-foreground shadow-sm hover:brightness-95"
                    : "border-border bg-surface text-foreground surface-card-shadow hover:border-primary/40"
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${
                    isPrimaryHeroCard
                      ? "bg-white/15 text-primary-foreground"
                      : "border border-border bg-surface-subtle text-foreground"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="mt-4 text-[15px] font-medium tracking-[-0.015em] leading-snug">
                  {tool.name}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Main Catalog: Professional PDF Tools */}
      <section aria-labelledby="all-tools-heading" className="mt-14 sm:mt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2
              id="all-tools-heading"
              className="text-[24px] font-semibold tracking-[-0.03em] text-foreground"
            >
              Professional PDF Tools
            </h2>
            <p className="mt-1 text-[14px] text-muted-foreground">
              {MAIN_PDF_TOOLS.length} browser-based utilities — zero upload, zero watermark
            </p>
          </div>

          {/* Inline Catalog Filter */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              aria-label="Filter tools"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by task or name…"
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-8 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Category Filter Pills */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar pill-fade-mask pr-8">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`h-8 shrink-0 rounded-full px-3.5 text-[13px] font-medium transition ${
              selectedCategory === "all"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-surface text-muted-foreground hover:text-foreground"
            }`}
          >
            All ({MAIN_PDF_TOOLS.length})
          </button>

          {SIDEBAR_CATEGORIES.map((cat) => {
            const count = MAIN_PDF_TOOLS.filter((t) => t.sidebarCategory === cat.id).length;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`h-8 shrink-0 rounded-full px-3.5 text-[13px] font-medium transition whitespace-nowrap ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-surface text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Grouped 3-Column Tool Grids */}
        <div className="mt-8 space-y-10">
          {groups.map((group) => (
            <div key={group.id}>
              <h3 className="mb-2 flex items-center justify-between border-b border-border pb-2.5 text-[12.5px] font-medium text-muted-foreground">
                <span>{group.label}</span>
                <span>{group.tools.length}</span>
              </h3>

              <div className="grid gap-x-4 gap-y-0.5 sm:grid-cols-2 xl:grid-cols-3">
                {group.tools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} />
                ))}
              </div>
            </div>
          ))}

          {groups.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border bg-surface py-12 px-4 text-center">
              <Search className="mx-auto h-6 w-6 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium text-foreground">
                No tools matched &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try searching for &ldquo;merge&rdquo;, &ldquo;bates&rdquo;, &ldquo;handwriting&rdquo;, or &ldquo;gst&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedCategory("all");
                }}
                className="mt-4 primary-button text-xs"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
