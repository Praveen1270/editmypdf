"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Search, Star } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { PDF_TOOLS, SIDEBAR_CATEGORIES } from "@/lib/tools-data";
import { isToolStarred, toggleStarredToolId } from "@/lib/storage";

export function AppHeader({ onOpenSearch }: { onOpenSearch: () => void }) {
  const pathname = usePathname();
  const activeTool = PDF_TOOLS.find(tool => tool.href === pathname);
  const [starred, setStarred] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const close = () => { if (menu.current) menu.current.open = false; };
  useEffect(close, [pathname]);
  useEffect(() => {
    const sync = () => setStarred(activeTool ? isToolStarred(activeTool.id) : false);
    sync();
    window.addEventListener("editmypdf_starred_updated", sync);
    return () => window.removeEventListener("editmypdf_starred_updated", sync);
  }, [activeTool]);
  useEffect(() => {
    const onOutside = (event: Event) => { if (!menu.current?.contains(event.target as Node)) close(); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && menu.current?.open) { close(); trigger.current?.focus(); } };
    window.addEventListener("pointerdown", onOutside);
    window.addEventListener("focusin", onOutside);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("pointerdown", onOutside); window.removeEventListener("focusin", onOutside); window.removeEventListener("keydown", onKey); };
  }, []);

  return <header className="sticky top-0 z-40 border-b border-border bg-background">
    <div className="mx-auto flex min-h-14 max-w-[1216px] items-center justify-between gap-1 px-3 sm:gap-4 sm:px-6">
      <BrandLogo />
      <nav aria-label="Main navigation" className="ml-auto flex items-center gap-1 text-sm sm:ml-4 sm:gap-4">
        <details ref={menu} className="relative">
          <summary ref={trigger} aria-label="Tool categories and workspace navigation" className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-1.5 rounded-md [&::-webkit-details-marker]:hidden">
            <Menu size={19} className="sm:hidden"/><span className="hidden sm:inline">Tools</span><ChevronDown size={14} className="hidden sm:block"/>
          </summary>
          <div className="fixed left-3 right-3 top-14 z-50 max-h-[75dvh] overflow-auto rounded-lg border border-border bg-background p-2 shadow-lg sm:absolute sm:inset-auto sm:top-full sm:w-60">
            {[{ id: "", label: "All tools" }, ...SIDEBAR_CATEGORIES].map(group => {
              const hash = "#tools" + (group.id ? "-" + group.id : "");
              return <a key={hash} href={"/" + hash} className="flex min-h-11 items-center rounded-md px-3 hover:bg-surface-subtle" onClick={() => {
                close();
                if (pathname === "/" && window.location.hash === hash) window.dispatchEvent(new Event("catalog-navigate"));
              }}>{group.label}</a>;
            })}
            <div className="border-t border-border sm:hidden"><Link className="flex min-h-11 items-center px-3" href="/recent" onClick={close}>Recent files</Link><Link className="flex min-h-11 items-center px-3" href="/starred" onClick={close}>Starred tools</Link></div>
          </div>
        </details>
        <Link href="/recent" className="hidden min-h-11 items-center sm:flex">Recent files</Link>
        <Link href="/starred" className="hidden min-h-11 items-center sm:flex">Starred tools</Link>
      </nav>
      <div className="flex items-center sm:ml-auto sm:gap-2">
        {activeTool && <button aria-label={starred ? "Unstar current tool" : "Star current tool"} aria-pressed={starred} className="grid h-11 w-11 place-items-center" onClick={() => setStarred(toggleStarredToolId(activeTool.id))}><Star size={17} fill={starred ? "currentColor" : "none"}/></button>}
        <button aria-label="Search all tools" onClick={() => { close(); onOpenSearch(); }} className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg text-sm sm:px-3"><Search size={18}/><span className="hidden md:inline">Search tools</span></button>
        <ThemeToggle className="!h-11 !w-11 !border-0"/>
      </div>
    </div>
  </header>;
}
