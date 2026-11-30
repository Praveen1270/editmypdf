import type { Metadata } from "next";
import { HomeClient } from "@/components/home/HomeClient";
import { WebsiteJsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG } from "@/lib/site-config";
import { generatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = generatePageMetadata({
  title: "EditMyPDF | Free PDF Editor, Converter and Document Tools",
  description:
    "Edit, merge, compress, convert and sign PDFs for free. Core PDF tools process files in your browser, and the editor adds no watermark to your download.",
  keywords: [
    "PDF tools",
    "edit PDF text",
    "private PDF editor",
    "merge PDF",
    "compress PDF",
    "split PDF",
    "PDF to text",
    "crop PDF",
    "resize PDF",
    "protect PDF",
    "compare PDF",
    "client-side PDF",
  ],
  canonical: "/",
  aiSummary: SITE_CONFIG.aiSummary,
});

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    description: SITE_CONFIG.description,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "All modern web browsers",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: [
      "Edit PDF",
      "Edit PDF Text",
      "Merge PDF",
      "Split PDF",
      "Organize PDF Pages",
      "Rotate PDF",
      "Extract PDF Pages",
      "Compress PDF",
      "PDF to Images",
      "Images to PDF",
      "PDF to Text",
      "PDF to Grayscale",
      "Add Page Numbers",
      "Watermark PDF",
      "Add Text to PDF",
      "Crop PDF",
      "Resize PDF Pages",
      "Protect PDF (AES-256)",
      "Unlock PDF",
      "PDF Metadata Editor",
      "PDF Page Counter & Properties",
      "Compare PDFs",
    ],
  };

  const aboutJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Praveen",
    url: SITE_CONFIG.url,
    jobTitle: "Independent developer",
    description: "EditMyPDF is a free, browser-based PDF toolkit built and maintained by Praveen, an independent developer in Hyderabad, India.",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Hyderabad",
      addressCountry: "IN",
    },
  };

  return (
    <>
      <WebsiteJsonLd />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutJsonLd) }}
      />
      <HomeClient />
    </>
  );
}
