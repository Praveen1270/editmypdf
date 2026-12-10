import Link from "next/link";

export function PdfAlternativesLink() {
  return (
    <aside className="mx-auto max-w-content px-4 py-6 text-sm text-text-secondary sm:px-6">
      Comparing PDF tools?{" "}
      <Link href="/ilovepdf-alternatives" className="font-semibold text-text-primary underline underline-offset-4">
        See our iLovePDF alternatives guide
      </Link>
      .
    </aside>
  );
}
