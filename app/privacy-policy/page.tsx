import Link from "next/link";
import { generatePageMetadata } from "@/lib/seo";
import { PROCESSING_NOTICE, STORAGE_NOTICE, ANALYTICS_NOTICE } from "@/lib/privacy-copy";

export const metadata = generatePageMetadata({
  title: "Privacy Policy for EditMyPDF Tools",
  canonical: "/privacy-policy",
  description: "Learn which EditMyPDF tools process files on your device, what optional connected tools can share, and how browser storage and analytics are used.",
});

export default function PolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Updated 30 November 2026</p>
      <section className="mt-8 border-t border-border pt-6">
        <h2 className="text-lg font-semibold">Document processing</h2>
        <p className="mt-2 leading-7 text-muted-foreground">{PROCESSING_NOTICE}</p>
      </section>
      <section className="mt-8 border-t border-border pt-6">
        <h2 className="text-lg font-semibold">Saved data</h2>
        <p className="mt-2 leading-7 text-muted-foreground">{STORAGE_NOTICE} See the <Link className="underline" href="/cookie-policy">cookie policy</Link> for instructions on clearing saved data.</p>
      </section>
      <section className="mt-8 border-t border-border pt-6">
        <h2 className="text-lg font-semibold">Analytics and hosting</h2>
        <p className="mt-2 leading-7 text-muted-foreground">{ANALYTICS_NOTICE}</p>
      </section>
      <p className="mt-8"><Link className="text-primary underline" href="/contact">Contact EditMyPDF</Link></p>
    </article>
  );
}
