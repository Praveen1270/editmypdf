import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/seo";
import { SITE_CONFIG } from "@/lib/site-config";
import { SITE_FAQ } from "@/lib/site-faq";

export const metadata: Metadata = generatePageMetadata({
  title: "PDF Tools FAQ and Browser Compatibility",
  description:
    "Find answers about local PDF processing, file size limits, browser compatibility, offline use and password protection when editing documents in your browser.",
  canonical: "/faq",
  keywords: ["editmypdf faq", "pdf privacy questions", "offline pdf faq"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_CONFIG.url },
        { "@type": "ListItem", position: 2, name: "Frequently Asked Questions", item: SITE_CONFIG.url + "/faq" },
      ],
    },
    mainEntity: SITE_FAQ.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      {children}
    </>
  );
}
