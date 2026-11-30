import { notFound } from "next/navigation";
import { generatePageMetadata } from "@/lib/seo";

export const metadata = generatePageMetadata({
  title: "Tool verification",
  description: "Run the development browser checks for PDF tools and inspect the results of the local tool verification suite.",
  canonical: "/tool-test",
  noindex: true,
});

export default async function ToolTestPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const { default: BrowserToolSmoke } = await import("@/tests/BrowserToolSmoke");
  return <BrowserToolSmoke />;
}
