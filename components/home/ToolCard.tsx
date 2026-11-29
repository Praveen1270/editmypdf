"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { ToolItem } from "@/lib/tools-data";
import { getToolIcon } from "@/lib/tool-icons";
import { toolCapability } from "@/lib/tool-capabilities";
import { isToolStarred, toggleStarredToolId } from "@/lib/storage";

interface ToolCardProps {
  tool: ToolItem;
}

export function ToolCard({ tool }: ToolCardProps) {
  const Icon = getToolIcon(tool.iconName);
  const capability = toolCapability(tool.id);
  const [starred, setStarred] = useState(false);

  useEffect(() => {
    const sync = () => setStarred(isToolStarred(tool.id));
    sync();
    window.addEventListener("editmypdf_starred_updated", sync);
    return () => window.removeEventListener("editmypdf_starred_updated", sync);
  }, [tool.id]);

  const handleToggleStar = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setStarred(toggleStarredToolId(tool.id));
  };

  return (
    <Link
      href={tool.href}
      itemScope
      itemType="https://schema.org/SoftwareApplication"
      className="group relative flex items-start gap-3 rounded-xl px-2.5 py-3 transition hover:bg-surface hover:shadow-paper"
    >
      <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] border border-border bg-surface text-foreground transition group-hover:border-primary/40 group-hover:text-primary">
        <Icon className="h-[17px] w-[17px]" />
      </span>

      <div className="min-w-0 flex-1 pr-10">
        <h4
          itemProp="name"
          className="truncate text-[14px] font-medium leading-5 tracking-[-0.01em] text-foreground"
        >
          {tool.name}
        </h4>
        <p
          itemProp="description"
          className="mt-0.5 line-clamp-2 text-[12.5px] leading-[1.45] text-muted-foreground"
        >
          {tool.shortDesc}
        </p>
        {capability?.external && (
          <span className="mt-1 inline-block text-[10px] font-medium text-primary">
            {capability.label}
          </span>
        )}
      </div>

      {/* Hover Keyboard Shortcut Keycaps + Star Toggle */}
      <div className="absolute right-2 top-2.5 flex items-center gap-1">
        {tool.shortcutKeys && tool.shortcutKeys.length > 0 && (
          <span className="hidden sm:inline-flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
            {tool.shortcutKeys.map((k) => (
              <kbd
                key={k}
                className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded border border-border bg-surface-subtle px-1 text-[10px] font-medium text-muted-foreground"
              >
                {k}
              </kbd>
            ))}
          </span>
        )}

        <button
          type="button"
          onClick={handleToggleStar}
          aria-label={starred ? `Unstar ${tool.name}` : `Star ${tool.name}`}
          title={starred ? "Remove from Starred" : "Star this tool"}
          className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
            starred
              ? "text-primary opacity-100"
              : "text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground"
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${starred ? "fill-current" : ""}`} />
        </button>
      </div>
    </Link>
  );
}
