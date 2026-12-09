"use client";

import { Languages } from "lucide-react";
import { APP_LANGUAGES, type AppLocale } from "@/lib/languages";

export function LanguagePicker({ locale, label, onChange }: {
  locale: AppLocale;
  label: string;
  onChange: (locale: AppLocale) => void;
}) {
  return (
    <label translate="no" className="group relative grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-surface-subtle">
      <Languages size={19} aria-hidden="true" />
      <select
        aria-label={label}
        title={label}
        dir="auto"
        value={locale}
        onChange={event => {
          const language = APP_LANGUAGES.find(item => item.code === event.currentTarget.value);
          if (language) onChange(language.code);
        }}
        className="absolute inset-0 w-full cursor-pointer opacity-0"
      >
        {APP_LANGUAGES.map(language => (
          <option key={language.code} value={language.code} lang={language.code}>{language.nativeName}</option>
        ))}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute inset-1 rounded-md ring-primary group-focus-within:ring-2" />
    </label>
  );
}
