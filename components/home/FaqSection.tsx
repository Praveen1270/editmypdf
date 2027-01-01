import Link from "next/link";

const questions = [
  ["Do I need an account?", "You can edit, merge, split, and convert documents without registering. Some optional online features require a service key."],
  ["Can I use a scanned document?", "Use Searchable PDF (OCR) to recognize text in a scan. The engine and language files download on first use. Check the recognized text before relying on it."],
  ["How large can my file be?", "The visual editor accepts PDFs up to 50 MB. Other tools have their own limits. Large images or long documents can reach your device’s memory limit before the file-size limit."],
  ["Where is the finished document?", "Use the download control after processing. Your browser saves the result using its download settings. Your original file stays intact."],
];

export function FaqSection() {
  return <section className="mt-12 grid gap-6 border-t border-border pt-8 sm:grid-cols-[1fr_2fr]">
    <div><h2 className="text-2xl font-semibold tracking-tight">Frequently asked questions</h2><Link href="/faq" className="inline-flex min-h-11 items-center text-sm font-medium text-primary">View all questions →</Link><Link className="block text-sm underline" href="/faq#free-limits">Free tools and file limits</Link></div>
    <div>{questions.map(([question,answer]) => <details className="border-b border-border" key={question}>
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">{question}</summary><p className="pb-4 text-sm leading-relaxed text-muted-foreground">{answer}</p>
    </details>)}</div>
  </section>;
}
