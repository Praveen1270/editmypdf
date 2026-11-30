import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function PrivacySecuritySection() {
  return <section aria-labelledby="privacy-heading" className="mt-12 grid gap-6 rounded-xl border border-border bg-surface-subtle p-5 sm:grid-cols-2 sm:p-8">
    <div><ShieldCheck size={24} className="mb-4 text-primary"/><h2 id="privacy-heading" className="text-2xl font-semibold tracking-tight">Where your files go</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Merge, sign, redact, and edit PDFs in your browser. These tools read your selected file on your device and create a copy for you to download.</p>
    </div>
    <div><h3 className="font-semibold">Tools that connect online</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        <Link className="font-medium text-primary underline" href="/ai-summarizer">Summarize PDF</Link>{" "}
        can produce a summary on your device. Its optional Gemini mode and{" "}
        <Link className="font-medium text-primary underline" href="/chat-with-pdf">Chat with PDF</Link>{" "}
        send extracted text to Google using your key. Translation, transcription and peer sharing can also send content to another service or device.
      </p>
      <Link className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary" href="/privacy-policy">Read the privacy policy →</Link>
    </div>
  </section>;
}
