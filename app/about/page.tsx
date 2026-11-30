import { MAIN_PDF_TOOLS } from "@/lib/tools-data";
import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Shield, ArrowRight, Zap } from "lucide-react";
import { PrivacyBadge } from "@/components/layout/PrivacyBadge";
import { generatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = generatePageMetadata({
  title: "About Our Browser-Based PDF Tools",
  description:
    "See how EditMyPDF lets you edit, merge, convert and redact PDFs for free in your browser, and learn when optional features connect to external services.",
  canonical: "/about",
  keywords: ["about editmypdf", "privacy pdf tools", "offline pdf philosophy"],
});

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-text-primary py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <FileText className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
            About EditMyPDF
          </h1>
          <p className="mt-3 text-base text-text-secondary">
            EditMyPDF offers {MAIN_PDF_TOOLS.length} primary tools. Core PDF operations run on your device. Optional connected features identify the service they use.
          </p>
          <div className="mt-4">
            <PrivacyBadge />
          </div>
        </div>

        <div className="mt-12 space-y-8 text-sm leading-relaxed text-text-secondary">
          <div>
            <p className="text-text-secondary leading-relaxed">
              EditMyPDF is an independent project built in India to make everyday PDF work possible in the browser. You can{" "}
              <Link href="/edit-pdf" className="text-text-primary font-semibold hover:underline">
                edit PDF text and sign forms
              </Link>
              ,{" "}
              <Link href="/merge-pdf" className="text-text-primary font-semibold hover:underline">
                merge PDF documents in order
              </Link>
              ,{" "}
              <Link href="/compress-pdf" className="text-text-primary font-semibold hover:underline">
                compress large PDF files locally
              </Link>
              , or{" "}
              <Link href="/redact-pdf" className="text-text-primary font-semibold hover:underline">
                permanently redact sensitive PDFs
              </Link>{" "}
              on your device. For example, you can join an application and its supporting documents into one PDF, then annotate or sign the result before sharing it.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-bold text-text-primary">Why run PDF tools client-side?</h2>
            <p className="mt-2 text-text-secondary">
              Executing pdf-lib, Mozilla PDF.js, and Web Crypto AES-256 routines inside browser memory eliminates server upload latency and third-party data retention. Read{" "}
              <Link href="/how-it-works" className="text-text-primary font-semibold hover:underline">
                how local PDF processing works
              </Link>{" "}
              or audit our{" "}
              <Link href="/security" className="text-text-primary font-semibold hover:underline">
                AES-256 cryptography architecture
              </Link>
              .
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-4">
            <div className="rounded-xl border border-border bg-surface-raised p-5">
              <Zap className="h-5 w-5 text-text-primary" />
              <h3 className="mt-3 font-semibold text-text-primary">Instant & Local</h3>
              <p className="mt-1 text-xs text-text-secondary">
                Zero network latency for uploads or downloads. Your CPU handles processing
                instantaneously.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface-raised p-5">
              <Shield className="h-5 w-5 text-text-primary" />
              <h3 className="mt-3 font-semibold text-text-primary">Zero Compromise Privacy</h3>
              <p className="mt-1 text-xs text-text-secondary">
                Your medical, legal, and financial PDFs remain securely on your computer.
              </p>
            </div>
          </div>

          <div className="pt-6">
            <h2 className="text-lg font-bold text-text-primary">Minimalist Design</h2>
            <p className="mt-2 text-text-secondary">
              EditMyPDF eliminates intrusive popups, complicated dashboards, noisy animations, and fabricated statistics. We focus purely on providing simple, functional utilities that get the job done reliably.
            </p>
          </div>

          <div className="mt-8 rounded-xl border border-border bg-surface-base p-6 text-center shadow-sm">
            <p className="font-semibold text-text-primary">Ready to work with your PDFs?</p>
            <p className="mt-2 text-xs text-text-secondary">
              Questions or feedback? Email{" "}
              <a href="mailto:founder@editmypdf.co.in" className="text-text-primary font-semibold hover:underline">
                founder@editmypdf.co.in
              </a>
            </p>
            <div className="mt-4">
              <Link
                href="/#tools"
                className="inline-flex items-center gap-1.5 rounded-lg bg-action-primary px-5 py-2.5 text-xs font-semibold text-action-primary-text transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <span>Explore All {MAIN_PDF_TOOLS.length} Tools</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
