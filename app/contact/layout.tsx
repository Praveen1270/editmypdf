import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = generatePageMetadata({
  title: "Contact EditMyPDF for Help and Support",
  description:
    "Get help with EditMyPDF, troubleshoot PDF and browser issues, report a bug, or contact the developer with a privacy question or feature request.",
  canonical: "/contact",
  keywords: ["contact editmypdf", "pdf tools support", "privacy pdf help"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
