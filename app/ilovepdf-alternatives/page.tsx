import Link from "next/link";
import { generatePageMetadata } from "@/lib/seo";

const title = "6 best iLovePDF alternatives for editing, merging, and compressing PDFs";

export const metadata = generatePageMetadata({
  title,
  description: "Compare six iLovePDF alternatives by free limits, PDF editing, OCR, pricing, and whether your files stay on your device.",
  canonical: "/ilovepdf-alternatives",
  keywords: ["ilovepdf alternatives", "free ilovepdf alternative"],
});

const options = [
  {
    name: "EditMyPDF", use: "Private one-off browser tasks", processing: "Core tools run on your device. Optional AI, translation, and sharing can use a connection.",
    access: "Free, no account for core tools.", url: "/how-it-works",
  },
  {
    name: "PDF24", use: "Free offline PDF utilities on Windows", processing: "Use PDF24 Creator for local processing. PDF24’s web tools are a separate option.",
    access: "Free web tools and Windows app.", url: "https://tools.pdf24.org/en/creator",
  },
  {
    name: "PDFgear", use: "Editing existing text on a desktop", processing: "Use the desktop editor for offline work.",
    access: "Core Windows editor is free.", url: "https://www.pdfgear.com/pdfgear-for-windows/index.htm",
  },
  {
    name: "Sejda", use: "Occasional existing-text edits in a browser", processing: "Choose Sejda Desktop for local processing.",
    access: "Free with task and file limits. Web is $5 for seven days or $7.50/month. Desktop + Web is $63/year where these rates apply.",
    url: "https://www.sejda.com/upgrade?view=pricing",
  },
  {
    name: "Smallpdf", use: "Routine web tools and e-signing", processing: "Browser tools use file uploads. Smallpdf also offers a desktop app.",
    access: "Free tier limits downloads. G2 lists $12/month or $108/year. Check the live regional price before subscribing.",
    url: "https://smallpdf.com/pricing",
  },
  {
    name: "Adobe Acrobat", use: "Frequent edits, OCR, and redaction", processing: "Desktop and browser workflows are available. Check which feature you’re using before handling sensitive files.",
    access: "US Standard is $14.99/month and Pro is $19.99/month, each with an annual commitment billed monthly.",
    url: "https://www.adobe.com/acrobat/pricing.html",
  },
];

const tools = [
  ["/merge-pdf", "Merge PDFs"],
  ["/compress-pdf", "Compress a PDF"],
  ["/edit-pdf", "Edit existing PDF text"],
  ["/ocr-pdf", "Recognize text in a scanned PDF"],
];

export default function ILovePdfAlternativesPage() {
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 text-text-primary sm:px-6">
      <header className="border-b border-border pb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-text-secondary">
          Try EditMyPDF for a quick merge or compression job in your browser, PDF24 Creator for offline Windows work,
          or PDFgear for desktop text edits. If you work with scans regularly, compare each tool’s OCR limits and export options.
        </p>
        <p className="mt-3 text-sm text-text-secondary">By the EditMyPDF team · Pricing reviewed December 10, 2026</p>
      </header>

      <section className="mt-8 space-y-4" aria-labelledby="comparison">
        <h2 id="comparison" className="text-2xl font-bold">Compare the alternatives</h2>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-surface-subtle">
              <tr>
                <th scope="col" className="p-3">Tool</th>
                <th scope="col" className="p-3">Best for</th>
                <th scope="col" className="p-3">Where files are processed</th>
                <th scope="col" className="p-3">Free access and pricing</th>
              </tr>
            </thead>
            <tbody>
              {options.map(({ name, use, processing, access, url }) => (
                <tr key={name} className="border-t border-border align-top">
                  <th scope="row" className="p-3 font-semibold">
                    <Link href={url} className="underline underline-offset-4">{name}</Link>
                  </th>
                  <td className="p-3">{use}</td>
                  <td className="p-3">{processing}</td>
                  <td className="p-3">{access}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-text-secondary">
          Prices reflect the linked plans and can vary by region. The Smallpdf figure comes from{" "}
          <a href="https://www.g2.com/products/smallpdf/pricing" className="underline">G2’s published pricing</a>.
        </p>
      </section>

      <section className="mt-10 space-y-4" aria-labelledby="merge-check">
        <h2 id="merge-check" className="text-2xl font-bold">A five-page merge test</h2>
        <p>
          We generated a two-page PDF and a three-page PDF with sample text. On December 10, 2026,
          EditMyPDF’s automated merge check returned one five-page PDF. A separate test through
          PDFgear’s browser tool also returned a five-page download.
        </p>
        <p className="text-sm text-text-secondary">
          This test checked page count. The table uses published plan and feature details for
          file handling, free limits, and the other workflows.
        </p>
      </section>

      <section className="mt-10 space-y-4" aria-labelledby="switching">
        <h2 id="switching" className="text-2xl font-bold">What to check before switching</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li><strong>Scans and image-only PDFs.</strong> Check whether OCR exports a searchable PDF and how many pages the plan covers.</li>
          <li><strong>Existing text.</strong> Try replacing a word in a real text line and check the spacing and font in the exported file.</li>
          <li><strong>Confidential files.</strong> Check the specific operation for uploads. A browser tool can process a file locally or send it to a server.</li>
          <li><strong>Recurring work.</strong> Check free limits for the job you repeat, including the number of files per batch and downloads per day.</li>
        </ul>
        <p className="text-sm text-text-secondary">
          These checks reflect concerns raised in{" "}
          <a href="https://www.g2.com/products/ilovepdf/reviews" className="underline">iLovePDF user reviews on G2</a> and{" "}
          <a href="https://www.reddit.com/r/opensource/comments/18nj72f/best_open_source_alternative_to_ilovepdf/" className="underline">
            a Reddit thread about offline and self-hosted alternatives
          </a>. The competitor comparison uses vendor documentation. EditMyPDF publishes this guide and is included in it.
        </p>
      </section>

      <section className="mt-10 space-y-3 rounded-lg border border-border bg-surface-subtle p-5" aria-labelledby="try">
        <h2 id="try" className="text-xl font-bold">Try a PDF task in your browser</h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {tools.map(([href, label]) => (
            <li key={href}><Link href={href} className="font-semibold underline underline-offset-4">{label}</Link></li>
          ))}
        </ul>
      </section>
    </article>
  );
}
