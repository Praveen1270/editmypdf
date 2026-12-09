"use client";

import { useEffect, useId, useState } from "react";
import { Coffee, X } from "lucide-react";

const DISMISS_KEY = "editmypdf-support-dismissed";

export function SupportCard({ floating = false }: { floating?: boolean }) {
  const titleId = useId();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!floating) return;
    try {
      setVisible(sessionStorage.getItem(DISMISS_KEY) !== "true");
    } catch {
      setVisible(true);
    }
  }, [floating]);

  function dismiss() {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "true");
    } catch {
      // Dismissal still applies to the current card when storage is unavailable.
    }
  }

  if (floating && !visible) return null;

  return (
    <aside
      aria-labelledby={titleId}
      className={`max-w-md rounded-xl border border-border bg-popover p-4 text-popover-foreground ${
        floating ? "fixed bottom-[max(1rem,env(safe-area-inset-bottom))] end-4 z-30 w-[calc(100%-2rem)] shadow-lg" : "relative w-full"
      }`}
    >
      {floating && <button
        type="button"
        aria-label="Dismiss support card"
        onClick={dismiss}
        className="absolute end-2 top-2 grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-accent-foreground"
      >
        <X aria-hidden="true" className="size-4" />
      </button>}
      <div className={`flex items-start gap-3 ${floating ? "pe-7" : ""}`}>
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
          <Coffee aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 id={titleId} className="text-lg font-bold tracking-tight">Love EditMyPDF?</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Buy me a coffee to help keep EditMyPDF free.
          </p>
        </div>
      </div>
      <div className={`mt-4 flex flex-wrap gap-2 ${floating ? "" : "sm:ps-14"}`}>
        <a
          href="https://buymeacoffee.com/praveen187"
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover ${floating ? "" : "w-full sm:w-auto"}`}
        >
          <Coffee aria-hidden="true" className="size-4" />
          Buy me a coffee
        </a>
        {floating && <button
          type="button"
          onClick={dismiss}
          className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold hover:bg-accent hover:text-accent-foreground"
        >
          Maybe later
        </button>}
      </div>
    </aside>
  );
}
