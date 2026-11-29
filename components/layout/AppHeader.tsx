"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Menu, X, ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

const links = [{ href: "/#tools", name: "All tools" }, { href: "/edit-pdf", name: "PDF editor" }, { href: "/workflows", name: "Workflows" }, { href: "/recent", name: "Recent files" }];
export function AppHeader({ onOpenSearch }: { onOpenSearch: () => void }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => { const close = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close); }, []);
  return <header className="site-header"><div className="header-inner"><BrandLogo /><nav className="desktop-nav" aria-label="Main navigation">{links.map(l => <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined}>{l.name}</Link>)}</nav><div className="header-actions"><button className="header-search" onClick={onOpenSearch} aria-label="Search all tools"><Search size={17} /><span>Search tools</span><kbd>Ctrl K</kbd></button><ThemeToggle /><button className="mobile-menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close navigation" : "Open navigation"}>{open ? <X size={21} /> : <Menu size={21} />}</button></div></div>{open && <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile navigation">{links.map(l => <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.name}<ArrowUpRight size={16} /></Link>)}</nav>}</header>;
}
