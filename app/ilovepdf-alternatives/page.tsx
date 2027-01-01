import Link from "next/link";
import { generatePageMetadata } from "@/lib/seo";

import { comparisonTitle as title, alternatives as options } from "@/lib/pdf-alternatives";

export const metadata = generatePageMetadata({
  title: "6 iLovePDF Alternatives for Editing, Merging and Compression",
  description: "Compare six iLovePDF alternatives by free limits, PDF editing, OCR, pricing, and whether your files stay on your device.",
  canonical: "/ilovepdf-alternatives",
  keywords: ["ilovepdf alternatives", "free ilovepdf alternative"],
});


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
          Use <Link className="underline" href="/edit-pdf">EditMyPDF</Link> to correct selectable text in a PDF up to 50 MB without signing up or adding a watermark. For offline Windows work, try PDF24 Creator. For desktop text edits, consider PDFgear.
        </p>
        <p className="mt-3 text-sm text-text-secondary">By the EditMyPDF team · Plan details checked January 2, 2027</p>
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
          Follow each tool’s link for current terms. Prices and available plans vary by country.
        </p>
      </section>

      <section className="mt-10 space-y-4" aria-labelledby="merge-check">
        <h2 id="merge-check" className="text-2xl font-bold">Try a two-page merge</h2>
        <p>
          Download the <a className="underline" href="/examples/statement-january.pdf" download>January</a> and <a className="underline" href="/examples/statement-february.pdf" download>February</a> sample statements. Open <Link className="underline" href="/merge-pdf">Merge PDF</Link>, select both files and place January first. Check the downloaded copy for two pages in that order. The combined limit is 150 MB, subject to device memory.
        </p>
      </section>

      <section className="mt-10 space-y-4" aria-labelledby="switching">
        <h2 id="switching" className="text-2xl font-bold">What to check before switching</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li><strong>Scans and image-only PDFs.</strong> For image-only pages, check whether OCR exports a searchable PDF and how many pages the plan covers.</li>
          <li><strong>Existing text.</strong> Try the <Link className="underline" href="/edit-pdf#worked-example">sample CV correction</Link> and check the spacing and font in the exported file.</li>
          <li><strong>Confidential files.</strong> EditMyPDF runs editing, merging and compression locally. Optional AI, translation and sharing can send content elsewhere. Check the specific operation for uploads. A browser tool can process a file locally or send it to a server.</li>
          <li><strong>Recurring work.</strong> For an upload limit, try the <Link className="underline" href="/compress-pdf#worked-example">500 KB example</Link> and verify the output. Check free limits for the job you repeat, including the number of files per batch and downloads per day.</li>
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
