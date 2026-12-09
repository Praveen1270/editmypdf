"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { PDF_TOOLS, type ToolItem, getSidebarCategoryLabel } from "@/lib/tools-data";
import { getToolIcon } from "@/lib/tool-icons";
import { toolCapability } from "@/lib/tool-capabilities";
import { UiMessages } from "@/components/i18n/UiMessages";
import { matchesToolQuery } from "@/lib/tool-directory";
import { translateLabel } from "@/lib/i18n/messages";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export function SearchModal({ isOpen, onClose, initialQuery = "" }: SearchModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [index, setIndex] = useState(0);
  const router = useRouter();
  const messages = useContext(UiMessages);

  useEffect(() => {
    if (!isOpen) { dialog.current?.close(); return; }
    setQuery(initialQuery);
    setIndex(0);
    dialog.current?.showModal();
    input.current?.focus();
  }, [isOpen, initialQuery]);
  useEffect(() => {
    if (isOpen) dialog.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [isOpen, index]);

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = isOpen ? PDF_TOOLS.filter(tool => matchesToolQuery(tool, getSidebarCategoryLabel(tool.sidebarCategory), terms, messages)) : [];
  if (terms.length) {
    const phrase = terms.join(" ");
    const rank = (tool: ToolItem) => {
      const names = [tool.name, translateLabel(messages, tool.name)].map(name => name.toLowerCase());
      return names.includes(phrase) ? 0 : names.some(name => name.startsWith(phrase)) ? 1 : 2;
    };
    matches.sort((left, right) => rank(left) - rank(right));
  }
  function choose(tool: ToolItem) {
    onClose();
    router.push(tool.href);
  }

  return <dialog ref={dialog} aria-labelledby="search-title" onCancel={onClose}
    className="m-auto w-[min(92vw,36rem)] overflow-hidden rounded-xl border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/50"
    onClick={event => { if (event.target === dialog.current) { const rect = dialog.current.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose(); } }}>
    <h2 className="sr-only" id="search-title">Search PDF tools</h2>
    <div className="flex items-center gap-2 border-b border-border px-3">
      <Search size={18}/>
      <input ref={input} type="text" role="combobox" aria-label="Search tools" aria-controls="tool-search-results" aria-autocomplete="list" aria-expanded={isOpen} aria-activedescendant={matches[index] ? "search-result-" + matches[index].id : undefined}
        className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none" placeholder="Search tools or file types" value={query} onChange={e => { setQuery(e.target.value); setIndex(0); }}
        onKeyDown={event => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setIndex(value => Math.max(0, Math.min(matches.length - 1, value + (event.key === "ArrowDown" ? 1 : -1))));
          } else if (event.key === "Enter" && matches[index]) {
            event.preventDefault();
            choose(matches[index]);
          }
        }}/>
      <button type="button" aria-label="Close search" className="grid h-11 w-11 place-items-center" onClick={onClose}><X size={18}/></button>
    </div>
    <ul id="tool-search-results" role="listbox" aria-label="Matching tools" className="max-h-[min(50dvh,26rem)] overflow-y-auto p-2">
      {matches.map((tool,i) => {
        const Icon = getToolIcon(tool.iconName);
        const capability = toolCapability(tool.id);
        return <li id={"search-result-" + tool.id} key={tool.id} role="option" aria-selected={i === index} onClick={() => choose(tool)}
          className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-md p-3 hover:bg-surface-subtle ${index === i ? "bg-surface-subtle" : ""}`}>
          <Icon size={17} className="mt-0.5 shrink-0 text-primary"/><span><strong className="block text-sm font-medium">{tool.name}</strong><span className="block text-xs text-muted-foreground">{capability?.label ?? tool.shortDesc}</span></span>
        </li>;
      })}
    </ul>
    {!matches.length && isOpen && <p role="status" className="px-4 pb-5 text-sm text-muted-foreground">No matching tools. Try another name or file type.</p>}
  </dialog>;
}
