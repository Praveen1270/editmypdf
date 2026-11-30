import { generatePageMetadata } from "@/lib/seo";

export const metadata = generatePageMetadata({
  title: "Starred Tools",
  description: "Open the PDF tools you have starred in this browser and manage your personal list of favorite utilities.",
  canonical: "/starred",
  noindex: true,
});

export default function StarredLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
