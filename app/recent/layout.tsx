import { generatePageMetadata } from "@/lib/seo";

export const metadata = generatePageMetadata({
  title: "Recent Files",
  description: "View PDF files you recently processed in this browser and remove individual entries or clear your local history.",
  canonical: "/recent",
  noindex: true,
});

export default function RecentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
