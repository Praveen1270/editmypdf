import { PdfExample } from "@/components/seo/PdfExample";
import type { Metadata } from "next";
import { generateToolMetadataById } from "@/lib/seo";
import { ToolJsonLd } from "@/components/seo/JsonLd";
import { PdfAlternativesLink } from "@/components/seo/PdfAlternativesLink";

export const metadata: Metadata = generateToolMetadataById("merge");

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolJsonLd toolId="merge" />
      {children}
      <PdfExample tool="merge" />
      <PdfAlternativesLink />
    </>
  );
}
