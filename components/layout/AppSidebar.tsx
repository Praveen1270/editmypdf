"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  Clock,
  Info,
  LayoutGrid,
  Lock,
  Search,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import {
  MAIN_PDF_TOOLS,
  SIDEBAR_CATEGORIES,
  SidebarCategoryId,
  getSidebarCategoryCounts,
  getToolsBySidebarCategory,
} from "@/lib/tools-data";
import { getToolIcon } from "@/lib/tool-icons";
import { getRecentFiles, getStarredToolIds } from "@/lib/storage";

interface AppSidebarProps {
  onOpenSearch: () => void;
  onNavigate?: () => void;
  showCloseButton?: boolean;
}

export function AppSidebar({
  onOpenSearch,
  onNavigate,
  showCloseButton = false,
}: AppSidebarProps) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [recentCount, setRecentCount] = useState(0);
  const [starredCount, setStarredCount] = useState(0);

  const counts = getSidebarCategoryCounts();

  useEffect(() => {
    const activeTool = MAIN_PDF_TOOLS.find((t) => t.href === pathname);
    if (activeTool) {
      setExpanded((prev) => ({ ...prev, [activeTool.sidebarCategory]: true }));
    }
  }, [pathname]);

  useEffect(() => {
    const syncCounts = () => {
      setRecentCount(getRecentFiles().length);
      setStarredCount(getStarredToolIds().length);
    };
    syncCounts();
    window.addEventListener("editmypdf_recent_updated", syncCounts);
    window.addEventListener("editmypdf_starred_updated", syncCounts);
    return () => {
      window.removeEventListener("editmypdf_recent_updated", syncCounts);
      window.removeEventListener("editmypdf_starred_updated", syncCounts);
    };
  }, []);

  const toggleCategory = (id: SidebarCategoryId) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <aside
      aria-label="PDF tools navigation"
      className="flex h-full w-[264px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground select-none"
    >
      {/* Brand Header */}
      <div className="flex h-14 shrink-0 items-center justify-between px-4 border-b border-border/60">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-primary text-primary-foreground shadow-sm">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-foreground">
            editmypdf<span className="text-muted-foreground font-normal">.co.in</span>
          </span>
        </Link>

        {showCloseButton && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Search Trigger */}
      <div className="px-3 pt-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            onOpenSearch();
          }}
          className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-surface px-2.5 text-[13px] text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span>Search Tools</span>
          </span>
          <kbd className="inline-flex h-5 items-center rounded-md border border-border bg-surface-subtle px-1.5 font-sans text-[11px] font-medium text-muted-foreground">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Workspace Links */}
      <nav aria-label="Workspace" className="mt-3 space-y-0.5 px-3 shrink-0">
        <Link
          href="/"
          onClick={onNavigate}
          className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] transition ${
            pathname === "/"
              ? "bg-primary/10 text-primary font-medium"
              : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
          }`}
        >
          <LayoutGrid className="h-4 w-4 shrink-0" />
          <span>Dashboard</span>
        </Link>

        <Link
          href="/recent"
          onClick={onNavigate}
          className={`flex h-9 items-center justify-between rounded-lg px-2.5 text-[13.5px] transition ${
            pathname === "/recent"
              ? "bg-primary/10 text-primary font-medium"
              : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0" />
            <span>Recent files</span>
          </span>
          {recentCount > 0 && (
            <span className="text-[11px] font-medium text-muted-foreground">{recentCount}</span>
          )}
        </Link>

        <Link
          href="/starred"
          onClick={onNavigate}
          className={`flex h-9 items-center justify-between rounded-lg px-2.5 text-[13.5px] transition ${
            pathname === "/starred"
              ? "bg-primary/10 text-primary font-medium"
              : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Star className="h-4 w-4 shrink-0" />
            <span>Starred</span>
          </span>
          {starredCount > 0 && (
            <span className="text-[11px] font-medium text-muted-foreground">{starredCount}</span>
          )}
        </Link>
      </nav>

      {/* Scrollable Tools Accordion */}
      <div className="mt-4 flex-1 overflow-y-auto px-3 pb-3">
        <div className="px-2.5 pb-1.5 text-[11px] font-medium text-muted-foreground">
          Tools
        </div>
        <div aria-label="PDF tools" className="space-y-0.5">
          {SIDEBAR_CATEGORIES.map((cat) => {
            const isOpen = !!expanded[cat.id];
            const catTools = getToolsBySidebarCategory(cat.id);
            const hasActive = catTools.some((t) => t.href === pathname);

            return (
              <div key={cat.id}>
                <button
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  aria-expanded={isOpen}
                  className={`flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-left text-[13.5px] transition ${
                    hasActive
                      ? "text-foreground font-medium"
                      : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
                  }`}
                >
                  <span className="truncate pr-2">{cat.label}</span>
                  <span className="flex items-center gap-1.5 shrink-0 text-[11px] text-muted-foreground">
                    <span>{counts[cat.id] || catTools.length}</span>
                    <ChevronRight
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        isOpen ? "rotate-90" : ""
                      }`}
                    />
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-0.5 mb-1.5 ml-2 space-y-0.5 border-l border-border pl-2">
                    {catTools.map((tool) => {
                      const Icon = getToolIcon(tool.iconName);
                      const isActive = pathname === tool.href;
                      return (
                        <Link
                          key={tool.id}
                          href={tool.href}
                          onClick={onNavigate}
                          className={`flex h-8 items-center gap-2 rounded-lg px-2 text-[12.5px] transition ${
                            isActive
                              ? "bg-primary/10 text-primary font-medium"
                              : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{tool.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Resources */}
        <div className="mt-5 px-2.5 pb-1.5 text-[11px] font-medium text-muted-foreground">
          Resources
        </div>
        <div className="space-y-0.5">
          <Link
            href="/how-it-works"
            onClick={onNavigate}
            className={`flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition ${
              pathname === "/how-it-works"
                ? "bg-primary/10 text-primary font-medium"
                : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>How It Works</span>
          </Link>
          <Link
            href="/security"
            onClick={onNavigate}
            className={`flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition ${
              pathname === "/security"
                ? "bg-primary/10 text-primary font-medium"
                : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
            }`}
          >
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>Security &amp; Privacy</span>
          </Link>
          <Link
            href="/about"
            onClick={onNavigate}
            className={`flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition ${
              pathname === "/about"
                ? "bg-primary/10 text-primary font-medium"
                : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
            }`}
          >
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>About EditMyPDF</span>
          </Link>
        </div>
      </div>

      {/* Pinned Sidebar Footer */}
      <div className="shrink-0 border-t border-border p-3">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-[11.5px] text-muted-foreground">
          <span className="status-dot shrink-0" />
          <span className="truncate font-medium text-foreground">100% Local Processing</span>
        </div>
      </div>
    </aside>
  );
}
