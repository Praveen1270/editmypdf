import Link from "next/link";
import { Download } from "lucide-react";
import { examples } from "@/lib/pdf-examples";

export function PdfExample({ tool }: { tool: keyof typeof examples }) {
  const { title, steps, files } = examples[tool];
  return (
    <section id="worked-example" aria-labelledby="example-title" className="mx-auto max-w-4xl scroll-mt-24 px-4 pt-8 sm:px-6">
      <h2 id="example-title" className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="my-4 flex flex-wrap gap-3">
        {files.map(([label, file]) => (
          <a key={file} href={`/examples/${file}.pdf`} download
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-raised">
            <Download size={16} aria-hidden /> {label}
          </a>
        ))}
      </div>
      <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-text-secondary">
        {steps.map(step => <li key={step}>{step}</li>)}
      </ol>
      <p className="mt-4 text-sm">
        <Link className="underline" href="/faq#free-limits">Free tools and file limits</Link>
        {tool === "edit-pdf" && <> · <Link className="underline" href="/ocr-pdf">Run OCR on a scan</Link></>}
      </p>
    </section>
  );
}
