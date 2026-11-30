"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertTriangle, HelpCircle } from "lucide-react";
import { RelatedTools } from "@/components/tools/RelatedTools";
import { EditPdfLazy } from "@/components/edit-pdf/EditPdfLazy";

export function EditPdfPageClient({ toolMeta }: { toolMeta: any }) {
  const [stage, setStage] = useState<string>("upload");
  const isEditing = stage === "editor" || stage === "processing" || stage === "done";

  return (
    <div className="w-full text-foreground pb-12">
      {!isEditing && (
        <div className="mx-auto max-w-[1120px] px-4 sm:px-8 pt-4 lg:pt-8">
          <header className="tp-header">
            <h1 className="tp-title">Edit PDF</h1>
            <p className="tp-lead">
              Edit existing text, add images or signatures, and download for free without an added watermark. Your PDF stays on your device.
            </p>
          </header>
        </div>
      )}

      {/* Embedded Full-Height Editor Canvas Frame */}
      <div className={isEditing ? "w-full" : "mx-auto max-w-[1120px] px-4 sm:px-8"}>
        <div
          data-editor
          className={
            isEditing
              ? "w-full"
              : "rounded-2xl border border-border bg-surface min-h-[460px] md:h-[calc(100dvh-22rem)] md:min-h-[520px] surface-card-shadow overflow-hidden flex flex-col justify-center"
          }
        >
          <EditPdfLazy onStageChange={setStage} />
        </div>
      </div>

      {/* Help content - only show when not actively editing */}
      {!isEditing && toolMeta && (
        <div className="mx-auto max-w-[1120px] space-y-10 px-4 pt-12 sm:px-8">
          <div className="border-t border-border pt-10">
            <h2 className="tp-h2">How to edit a PDF</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {toolMeta.steps.map((step: any, idx: number) => (
                <div key={idx} className="rounded-xl border border-border bg-surface p-5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                    {idx + 1}
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span>Capabilities &amp; Features</span>
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                {toolMeta.features.map((feat: any, idx: number) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 font-bold text-primary">•</span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                <span>Important Notes &amp; Limitations</span>
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                {toolMeta.limitations.map((lim: any, idx: number) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 font-bold">•</span>
                    <span>{lim}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <h2 className="tp-h2 flex items-center gap-2">
              <HelpCircle className="h-4.5 w-4.5 text-primary" />
              <span>Frequently Asked Questions</span>
            </h2>
            <div className="divide-y divide-border border-y border-border">
              {toolMeta.faq.map((item: any, idx: number) => (
                <div key={idx} className="py-4">
                  <h3 className="text-sm font-semibold text-foreground">{item.q}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.a}</p>
                </div>
              ))}
            </div>
          </div>

          <RelatedTools currentToolId="edit-pdf" />
        </div>
      )}
    </div>
  );
}
