"use client";

import { useCallback, useEffect, useState } from "react";
import { AppHeader } from "./AppHeader";
import { Footer } from "./Footer";
import { SearchModal } from "@/components/modals/SearchModal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setOpen(value => !value); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return <div className="flex min-h-dvh flex-col bg-background text-foreground">
    <a className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-background focus:p-3" href="#main-content">Skip to content</a>
    <AppHeader onOpenSearch={() => setOpen(true)}/>
    <main id="main-content" className="min-w-0 flex-1">{children}</main>
    <Footer/>
    <SearchModal isOpen={open} onClose={close}/>
  </div>;
}
