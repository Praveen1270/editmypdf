"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getRelatedTools } from "@/lib/related-tools";
import { getToolIcon } from "@/lib/tool-icons";

interface RelatedToolsProps {
  currentToolId: string;
}

export function RelatedTools({ currentToolId }: RelatedToolsProps) {
  const related = getRelatedTools(currentToolId, 4);

  return (
    <section className="mt-14 border-t border-border pt-10" aria-label="Related PDF tools">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
            Related PDF Tools
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Continue your workflow locally in browser memory with zero uploads.
          </p>
        </div>
        <Link
          href="/#tools"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          <span>View all tools</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((tool) => {
          const Icon = getToolIcon(tool.iconName);
          return (
            <Link
              key={tool.id}
              href={tool.href}
              className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 transition hover:border-primary/40 surface-card-shadow"
            >
              <div>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-subtle text-primary">
                  <Icon className="h-4 w-4" />
                </div>
              <h3 className="mt-3 text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                {tool.name}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                {tool.shortDesc || tool.description}
              </p>
            </div>
              <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-primary">
                <span>Open {tool.name}</span>
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
