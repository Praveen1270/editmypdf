"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AppHeader } from "./AppHeader";
import { Footer } from "./Footer";
import { SupportCard } from "./SupportCard";
import { SearchModal } from "@/components/modals/SearchModal";
import { UiMessages } from "@/components/i18n/UiMessages";
import { getAppLanguage, getPreferredAppLocale, type AppLocale } from "@/lib/languages";
import core from "@/lib/i18n/core.json";
import { localizeUi } from "@/lib/i18n/localize-ui";
import type { Messages } from "@/lib/i18n/messages";

const LANGUAGE_KEY = "editmypdf-language";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState<AppLocale>("en");
  const [extra, setExtra] = useState<{ locale: AppLocale; messages: Messages }>();
  const shell = useRef<HTMLDivElement>(null);
  const coreMessages = locale === "en" ? undefined : core[locale];
  const extraMessages = extra?.locale === locale ? extra.messages : undefined;
  const messages = useMemo(() => {
    if (!coreMessages) return {};
    return {
      "All Tools": coreMessages["All tools"],
      "Merge PDFs": coreMessages["Merge PDF"],
      "Drop your PDF files here": coreMessages["Drop your PDFs here"],
      "Search PDF tools": coreMessages["Search tools"],
      "Search tools or file types": coreMessages["Search tools"],
      "Filter tools": coreMessages["Search tools"],
      "Search by task or file type": coreMessages["Search tools"],
      ...extraMessages,
      ...coreMessages,
    };
  }, [coreMessages, extraMessages]);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(LANGUAGE_KEY);
    } catch {}
    const preferred = getAppLanguage(saved)?.code ??
      getPreferredAppLocale([...navigator.languages, navigator.language]);
    setLocale(preferred);
  }, []);

  useEffect(() => {
    if (locale === "en") return;
    let current = true;
    import(`@/lib/i18n/catalogs/${locale}.json`)
      .then(module => { if (current) setExtra({ locale, messages: module.default }); })
      .catch(() => {});
    return () => { current = false; };
  }, [locale]);

  useEffect(() => {
    const language = getAppLanguage(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = language && "direction" in language ? language.direction : "ltr";
  }, [locale]);

  useEffect(() => {
    if (locale === "en" || !shell.current) return;
    return localizeUi(shell.current, messages);
  }, [locale, messages]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setOpen(value => !value); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return <UiMessages.Provider value={messages}><div ref={shell} className="flex min-h-dvh flex-col bg-background text-foreground">
    <a className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-background focus:p-3" href="#main-content">Skip to content</a>
    <AppHeader onOpenSearch={() => setOpen(true)} />
    <main id="main-content" className="min-w-0 flex-1">{children}</main>
    <Footer/>
    {pathname !== "/" && <SupportCard floating />}
    <SearchModal isOpen={open} onClose={close}/>
  </div></UiMessages.Provider>;
}
