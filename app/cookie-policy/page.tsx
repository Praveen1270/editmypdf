import Link from "next/link";
import { generatePageMetadata } from "@/lib/seo";
import { ANALYTICS_NOTICE, STORAGE_NOTICE } from "@/lib/privacy-copy";

export const metadata = generatePageMetadata({
  title: "Cookie Policy and Browser Storage",
  canonical: "/cookie-policy",
  description: "See what EditMyPDF saves in your browser for preferences and offline use, how usage analytics work, and how to clear local data.",
});

export default function PolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">Cookies and browser storage</h1>
      <p className="mt-2 text-sm text-muted-foreground">Updated 29 November 2026</p>
      <section className="mt-8 border-t border-border pt-6">
        <h2 className="text-lg font-semibold">Usage analytics</h2>
        <p className="mt-2 leading-7 text-muted-foreground">{ANALYTICS_NOTICE}</p>
      </section>
      <section className="mt-8 border-t border-border pt-6">
        <h2 className="text-lg font-semibold">Storage on your device</h2>
        <p className="mt-2 leading-7 text-muted-foreground">{STORAGE_NOTICE}</p>
      </section>
      <p className="mt-8"><Link className="text-primary underline" href="/contact">Contact EditMyPDF</Link></p>
    </article>
  );
}
