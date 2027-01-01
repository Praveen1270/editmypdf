import { PdfExample } from "@/components/seo/PdfExample";
import type { Metadata } from "next";
import { generateToolMetadataById } from "@/lib/seo";
import { ToolJsonLd } from "@/components/seo/JsonLd";
import { PdfAlternativesLink } from "@/components/seo/PdfAlternativesLink";

export const metadata: Metadata = generateToolMetadataById("edit-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolJsonLd toolId="edit-pdf" />
      {children}
      <PdfExample tool="edit-pdf" />
      <PdfAlternativesLink />
    </>
  );
}
