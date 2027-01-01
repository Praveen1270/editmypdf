import { PdfExample } from "@/components/seo/PdfExample";
import type { Metadata } from "next";
import { generateToolMetadataById } from "@/lib/seo";
import { ToolJsonLd } from "@/components/seo/JsonLd";
import { PdfAlternativesLink } from "@/components/seo/PdfAlternativesLink";

export const metadata: Metadata = generateToolMetadataById("compress");

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolJsonLd toolId="compress" />
      {children}
      <PdfExample tool="compress" />
      <PdfAlternativesLink />
    </>
  );
}
