import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function PrivacySecuritySection() {
  return <section aria-labelledby="privacy-heading" className="mt-12 grid gap-6 rounded-xl border border-border bg-surface-subtle p-5 sm:grid-cols-2 sm:p-8">
    <div><ShieldCheck size={24} className="mb-4 text-primary"/><h2 id="privacy-heading" className="text-2xl font-semibold tracking-tight">Where your files go</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Merge, sign, redact, and edit PDFs in your browser. These tools read your selected file on your device and create a copy for you to download.</p>
    </div>
    <div><h3 className="font-semibold">Tools that connect online</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Translation, optional AI services, transcription, and peer sharing can send content to another service or device. Check the processing details before you start.</p>
      <Link className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary" href="/privacy-policy">Read the privacy policy →</Link>
    </div>
  </section>;
}
