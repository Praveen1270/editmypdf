"use client";

import React, { ReactNode } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ChevronRight,
  HelpCircle,
} from "lucide-react";
import Link from "next/link";
import { RelatedTools } from "./RelatedTools";
import { toolCapability } from "@/lib/tool-capabilities";
import { getMasterCategoryId, MASTER_CATEGORIES } from "@/lib/tools-data";
import { getToolById } from "@/lib/tool-directory";

interface ToolPageLayoutProps {
  toolId: string;
  toolName: string;
  description: string;
  children: ReactNode;
  content?: ReactNode;
}

export function ToolPageLayout({
  toolId,
  toolName,
  description,
  children,
  content,
}: ToolPageLayoutProps) {
  const capability = toolCapability(toolId);
  const toolMeta = getToolById(toolId);

  const categoryId = toolMeta ? getMasterCategoryId(toolMeta) : undefined;
  const category = MASTER_CATEGORIES.find(item => item.id === categoryId);
  return (
    <div className="tool-page w-full text-foreground">
      <div className="mx-auto w-full max-w-[1120px] px-4 pb-16 pt-5 sm:px-8 lg:pt-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs text-muted-foreground">
          <Link className="underline-offset-4 hover:underline" href="/#tools">All tools</Link>
          {category && <><ChevronRight aria-hidden className="h-3 w-3" /><span>{category.name}</span></>}
        </nav>
        <header className="mb-5 max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{toolName}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p>
        </header>
        <section className="tool-workspace min-w-0 rounded-xl border border-border bg-surface" aria-label={toolName + " workspace"}>
          <div className="flex items-start gap-2 rounded-t-xl border-b border-border bg-surface-subtle px-4 py-3 text-xs leading-relaxed sm:px-6">
            <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>{capability ? <><strong>{capability.label}.</strong> {capability.detail}</> : "Your document is processed locally in this browser."}</p>
          </div>
          <div className="min-w-0 break-words p-3 sm:p-6">{children}</div>
        </section>

        {/* Helpful Guide, Capabilities, Limitations & FAQs */}
        {toolMeta && (
          <article className="mx-auto mt-14 max-w-5xl space-y-10 border-t border-border pt-10">
            {toolMeta.steps && toolMeta.steps.length > 0 && (
              <section>
                <h2 className="tp-h2">How to use {toolName}</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {toolMeta.steps.map((step, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-border bg-surface p-5"
                    >
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary text-xs font-bold">
                        {idx + 1}
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-foreground">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {step.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {toolMeta.features && toolMeta.features.length > 0 && (
                <div className="rounded-xl border border-border bg-surface p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    <span>Capabilities &amp; Features</span>
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                    {toolMeta.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-0.5 font-bold text-primary">•</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {toolMeta.limitations && toolMeta.limitations.length > 0 && (
                <div className="rounded-xl border border-border bg-surface p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                    <span>Important Notes &amp; Limitations</span>
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                    {toolMeta.limitations.map((lim, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-0.5 font-bold text-muted-foreground">•</span>
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {toolMeta.faq && toolMeta.faq.length > 0 && (
              <section>
                <h2 className="tp-h2 flex items-center gap-2">
                  <HelpCircle className="h-4.5 w-4.5 text-primary" />
                  <span>Frequently Asked Questions</span>
                </h2>
                <div className="divide-y divide-border border-y border-border">
                  {toolMeta.faq.map((item, idx) => (
                    <div key={idx} className="py-4">
                      <h3 className="text-sm font-semibold text-foreground">{item.q}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {item.a}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </article>
        )}

        {content && <div className="mx-auto mt-12 max-w-5xl">{content}</div>}

        <div className="mx-auto mt-12 max-w-5xl">
          <RelatedTools currentToolId={toolId} />
        </div>
      </div>
    </div>
  );
}
