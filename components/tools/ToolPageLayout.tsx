"use client";

import React, { ReactNode } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Infinity as InfinityIcon,
  Sliders,
  HelpCircle,
} from "lucide-react";
import { RelatedTools } from "./RelatedTools";
import { toolCapability } from "@/lib/tool-capabilities";
import { PDF_TOOLS } from "@/lib/tools-data";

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
  const toolMeta = PDF_TOOLS.find((t) => t.id === toolId);

  return (
    <div className="tool-page w-full text-foreground">
      <div className="mx-auto w-full max-w-[1120px] px-4 sm:px-8 pb-16 pt-4 lg:pt-8">
        {/* Centered Header (ihatepdf.cv tp-header pattern) */}
        <header className="tp-header">
          <h1 className="tp-title">{toolName}</h1>
          <p className="tp-lead">{description}</p>
        </header>

        {/* Main Interactive Tool Workspace */}
        <div className="tool-workspace mx-auto max-w-5xl space-y-8">
          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-7 surface-card-shadow">
            {capability && (
              <div
                role="note"
                className="mb-5 rounded-xl border border-border bg-surface-subtle px-4 py-3 text-[13px]"
              >
                <span className="font-semibold text-foreground">{capability.label}:</span>{" "}
                <span className="text-muted-foreground">{capability.detail}</span>
              </div>
            )}
            {children}
          </div>

          {/* 3-Column Value Prop Row (matching ihatepdf.cv workspace strip) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center gap-3 mb-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-primary">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-semibold text-foreground">
                  {capability?.external ? "Transparent Connection" : "100% Private"}
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {capability?.external
                  ? "This connected tool only transmits data when you initiate an external AI or P2P session."
                  : "Your files never leave your device. Everything runs directly in your browser."}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center gap-3 mb-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-primary">
                  <InfinityIcon className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-semibold text-foreground">No Limits</h2>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Free to use with zero watermarks, zero sign-up walls, and no artificial daily caps.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center gap-3 mb-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-primary">
                  <Sliders className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-semibold text-foreground">Full Control</h2>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Preview documents, adjust pages or quality settings, and verify output before downloading.
              </p>
            </div>
          </div>
        </div>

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
