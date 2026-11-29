import { notFound } from "next/navigation";
export const metadata = { title: "Tool verification", robots: { index: false, follow: false } };

export default async function ToolTestPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const { default: BrowserToolSmoke } = await import("@/tests/BrowserToolSmoke");
  return <BrowserToolSmoke />;
}
