import MarkdownIt from "markdown-it";
import { notFound } from "next/navigation";
import { getGuide, guideEntries } from "@/lib/guides";
import { generatePageMetadata } from "@/lib/seo";
import { SITE_CONFIG } from "@/lib/site-config";

export function generateStaticParams() {
  return guideEntries().map(({ path }) => {
    const [, , lang, ...slug] = path.split("/");
    return { lang, slug };
  });
}
type Props = { params: Promise<{ lang: string; slug?: string[] }> };

async function readGuide({ params }: Props) {
  const { lang, slug = [] } = await params;
  const path = ["/guides", lang, ...slug].join("/");
  const guide = getGuide(path);
  if (!guide) notFound();
  return { ...guide, path };
}

export async function generateMetadata(props: Props) {
  const g = await readGuide(props);
  const meta = generatePageMetadata({
    title: g.title, description: g.summary, canonical: g.path,
    type: g.isArticle ? "article" : "website", publishedTime: g.published, modifiedTime: g.modified,
  });
  return { ...meta, alternates: { ...meta.alternates, languages: {
    [g.lang]: g.path, [g.lang === "en" ? "es" : "en"]: g.alternate,
  } }, openGraph: { ...meta.openGraph, locale: g.lang === "es" ? "es_ES" : "en_US" } };
}

const renderer = new MarkdownIt({ html: false });
export default async function GuidePage(props: Props) {
  const g = await readGuide(props);
  const schema = {
    "@context": "https://schema.org", "@type": g.isArticle ? "Article" : "CollectionPage",
    headline: g.title, description: g.summary, inLanguage: g.lang,
    mainEntityOfPage: SITE_CONFIG.url + g.path, datePublished: g.published,
    dateModified: g.modified, author: { "@type": "Organization", name: SITE_CONFIG.author },
  };
  return <article lang={g.lang} className="mx-auto max-w-3xl space-y-5 px-5 py-12 leading-relaxed [&_h1]:text-3xl [&_h1]:font-semibold [&_h2]:pt-3 [&_h2]:text-xl [&_h2]:font-semibold [&_ol]:list-decimal [&_ul]:list-disc [&_li]:ml-6 [&_li]:mb-2 [&_a]:text-primary [&_a]:underline">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <div className="space-y-5" dangerouslySetInnerHTML={{ __html: renderer.render(g.markdown) }} />
  </article>;
}
