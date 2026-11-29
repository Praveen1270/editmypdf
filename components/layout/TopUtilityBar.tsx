"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu, Search, Star } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { PDF_TOOLS, getSidebarCategoryLabel } from "@/lib/tools-data";
import { isToolStarred, toggleStarredToolId } from "@/lib/storage";

interface TopUtilityBarProps {
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
}

const STATIC_LABELS: Record<string, string> = {
  "/": "Dashboard",
  "/recent": "Recent files",
  "/starred": "Starred",
  "/about": "About",
  "/how-it-works": "How It Works",
  "/security": "Security",
  "/faq": "FAQ",
  "/contact": "Contact",
  "/privacy-policy": "Privacy Policy",
  "/terms": "Terms",
  "/disclaimer": "Disclaimer",
  "/cookie-policy": "Cookie Policy",
  "/accessibility": "Accessibility",
  "/offline": "Offline",
};

export function TopUtilityBar({ onOpenMobileMenu, onOpenSearch }: TopUtilityBarProps) {
  const pathname = usePathname();
  const activeTool = PDF_TOOLS.find((t) => t.href === pathname);
  const [starred, setStarred] = useState(false);

  useEffect(() => {
    if (!activeTool) {
      setStarred(false);
      return;
    }
    const sync = () => setStarred(isToolStarred(activeTool.id));
    sync();
    window.addEventListener("editmypdf_starred_updated", sync);
    return () => window.removeEventListener("editmypdf_starred_updated", sync);
  }, [activeTool]);

  const staticTitle = STATIC_LABELS[pathname];

  return (
    <header className="z-20 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/95 px-2 sm:px-5 backdrop-blur-sm">
      {/* Mobile hamburger */}
      <button
        type="button"
        onClick={onOpenMobileMenu}
        aria-label="Open navigation menu"
        aria-controls="mobile-drawer"
        className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-subtle hover:text-foreground lg:hidden"
      >
        <Menu className="h-[19px] w-[19px]" />
      </button>

      {/* Mobile compact brand mark */}
      <Link
        href="/"
        aria-label="Go to dashboard"
        className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-primary text-primary-foreground sm:hidden"
      >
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
      </Link>

      {/* Desktop / Tablet Breadcrumb */}
      <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-[13px] min-w-0">
        <Link
          href="/"
          className={`transition truncate ${
            pathname === "/"
              ? "font-medium text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Dashboard
        </Link>

        {activeTool ? (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
            <span className="text-muted-foreground truncate">
              {getSidebarCategoryLabel(activeTool.sidebarCategory)}
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
            <span className="font-medium text-foreground truncate">{activeTool.name}</span>
          </>
        ) : (
          pathname !== "/" && (
            <>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
              <span className="font-medium text-foreground truncate">
                {staticTitle || pathname.replace(/^\//, "").replace(/-/g, " ")}
              </span>
            </>
          )
        )}
      </nav>

      <div className="flex-1" />

      {/* Tool Star button */}
      {activeTool && (
        <button
          type="button"
          onClick={() => setStarred(toggleStarredToolId(activeTool.id))}
          aria-label={starred ? "Remove from Starred tools" : "Add to Starred tools"}
          title={starred ? "Starred tool" : "Star this tool"}
          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
            starred
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border bg-surface text-muted-foreground hover:text-foreground"
          }`}
        >
          <Star className={`h-4 w-4 ${starred ? "fill-current" : ""}`} />
        </button>
      )}

      {/* Mobile Search Trigger */}
      <button
        type="button"
        onClick={onOpenSearch}
        aria-label="Search tools"
        className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-subtle hover:text-foreground lg:hidden"
      >
        <Search className="h-[17px] w-[17px]" />
      </button>

      {/* Theme Toggle */}
      <ThemeToggle className="h-9 w-9 border-border bg-surface" />
    </header>
  );
}
