"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "Is EditMyPDF really 100% free with no limits or watermarks?",
    a: "Yes. Every tool on EditMyPDF runs locally in your browser without paywalls, accounts, watermarks, or daily conversion caps.",
  },
  {
    q: "Are my PDF files uploaded to a server?",
    a: "Core PDF tools process documents strictly in your browser memory using WebAssembly and JavaScript (pdf-lib, PDF.js, Tesseract.js). Only AI tools (when you supply a Gemini API key) and P2P sharing (direct WebRTC peer connection) transmit data externally, and both are clearly labeled.",
  },
  {
    q: "What file sizes are supported?",
    a: "The visual PDF editor supports PDFs up to 50 MB, and most standalone tools accept files up to 150 MB depending on your device's available RAM.",
  },
  {
    q: "How do I edit existing text inside a PDF?",
    a: "Open Edit PDF & Add Signature, choose your PDF, and click directly on any text paragraph to edit it using bundled metric-compatible fonts, or add signatures, shapes, highlights, and images.",
  },
  {
    q: "What is the difference between Redact PDF, Auto-Redact PII, and Redaction Checker?",
    a: "Redact PDF and Auto-Redact PII permanently rasterize affected pages so underlying text operators are erased, while Redaction Checker audits an existing PDF to catch text still hiding under black rectangles or unapplied annotations.",
  },
  {
    q: "Does EditMyPDF work offline and on mobile phones?",
    a: "Yes. Once cached as a PWA, core PDF tools run offline, and every workspace adapts to phones and tablets with a slide-in tool drawer and touch-friendly controls.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="mt-16 sm:mt-20">
      <div className="mb-6">
        <h2 className="text-[24px] font-semibold tracking-[-0.03em] text-foreground">
          Frequently Asked Questions
        </h2>
        <p className="mt-1 text-[14px] text-muted-foreground">
          Privacy architecture, supported formats, and local browser processing.
        </p>
      </div>

      <div className="divide-y divide-border border-y border-border">
        {FAQS.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={faq.q}>
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between py-4 text-left transition hover:text-primary"
              >
                <span className="pr-4 text-[15px] font-medium text-foreground">
                  {faq.q}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="pb-4 text-[13.5px] leading-relaxed text-muted-foreground">
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-[13px] text-muted-foreground">
        Still have questions?{" "}
        <Link href="/contact" className="font-medium text-primary hover:underline">
          Contact us
        </Link>{" "}
        or inspect{" "}
        <Link href="/how-it-works" className="font-medium text-primary hover:underline">
          how local processing works
        </Link>
        .
      </p>
    </section>
  );
}
