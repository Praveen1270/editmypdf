"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppSidebar } from "./AppSidebar";
import { TopUtilityBar } from "./TopUtilityBar";
import { SearchModal } from "@/components/modals/SearchModal";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground font-sans transition-colors duration-150">
      {/* Desktop Persistent Sidebar */}
      <div className="hidden lg:flex h-full shrink-0">
        <AppSidebar onOpenSearch={() => setSearchModalOpen(true)} />
      </div>

      {/* Mobile Slide-In Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-[70] lg:hidden"
        >
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-[1px] transition-opacity duration-200"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex max-w-[86vw] shadow-2xl">
            <AppSidebar
              onOpenSearch={() => setSearchModalOpen(true)}
              onNavigate={() => setMobileMenuOpen(false)}
              showCloseButton
            />
          </div>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        <TopUtilityBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSearch={() => setSearchModalOpen(true)}
        />

        <main aria-label="PDF tool workspace" className="flex-1 overflow-y-auto min-w-0">
          <div className="min-h-full flex flex-col">
            <div className="flex-1">{children}</div>

            {/* Minimal, unobtrusive legal & info links at bottom */}
            <footer className="mt-auto border-t border-border/70 px-4 sm:px-8 py-5 text-[12px] text-muted-foreground">
              <div className="mx-auto flex max-w-[1120px] flex-col sm:flex-row items-center justify-between gap-3">
                <span>
                  © {new Date().getFullYear()} EditMyPDF · 100% client-side PDF workspace
                </span>
                <nav aria-label="Footer links" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                  <Link href="/about" className="hover:text-foreground transition">About</Link>
                  <Link href="/how-it-works" className="hover:text-foreground transition">How It Works</Link>
                  <Link href="/security" className="hover:text-foreground transition">Security</Link>
                  <Link href="/privacy-policy" className="hover:text-foreground transition">Privacy</Link>
                  <Link href="/terms" className="hover:text-foreground transition">Terms</Link>
                  <Link href="/faq" className="hover:text-foreground transition">FAQ</Link>
                  <Link href="/contact" className="hover:text-foreground transition">Contact</Link>
                </nav>
              </div>
            </footer>
          </div>
        </main>
      </div>

      {/* Global Ctrl+K Search Modal */}
      <SearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </div>
  );
}
