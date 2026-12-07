import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { SITE_CONFIG } from "@/lib/site-config";
import { POPULAR_TOOLS } from "@/lib/tools-data";

export function Footer() {
  const groups = [
    { title: "Popular tools", links: POPULAR_TOOLS.map(tool => [tool.href, tool.name]) },
    { title: "EditMyPDF", links: [["/guides/en","PDF print guides"],["/about","About"],["/how-it-works","How it works"],["/faq","FAQ"],["/contact","Contact"]] },
    { title: "Policies", links: [["/security","Security"],["/privacy-policy","Privacy"],["/terms","Terms"],["/accessibility","Accessibility"],["/cookie-policy","Cookies"],["/disclaimer","Disclaimer"]] },
  ];
  const listedOn: Array<[string, string]> = [
    ["https://dailypings.com", "DailyPings"],
    ["https://launched.tools", "Launched"],
    ["https://shiporsleep.com", "ShipOrSleep"],
    ["https://www.showmysites.com", "ShowMySites"],
    ["https://turbo0.com", "Turbo0"],
    ["https://twelve.tools", "Twelve Tools"],
    ["https://yo.directory", "Yo.directory"],
  ];
  return <footer className="border-t border-border bg-surface-subtle pb-[env(safe-area-inset-bottom)]">
    <div className="mx-auto grid max-w-[1216px] grid-cols-2 gap-6 px-4 py-8 sm:grid-cols-4 sm:px-6">
      <div className="col-span-2 sm:col-span-1"><BrandLogo/><p className="mt-2 text-xs text-muted-foreground">© {new Date().getFullYear()} EditMyPDF</p><a className="inline-flex min-h-11 items-center text-sm hover:underline" href={SITE_CONFIG.githubUrl}>GitHub</a></div>
      {groups.map(group => <nav key={group.title} aria-label={group.title + " footer links"}>
        <h2 className="mb-1 text-sm font-semibold">{group.title}</h2>
        {group.links.map(([href,name]) => <Link key={href} href={href} prefetch={false} className="flex min-h-11 items-center text-sm text-muted-foreground hover:text-primary">{name}</Link>)}
      </nav>)}
    </div>
    <div className="mx-auto max-w-[1216px] px-4 pb-6 sm:px-6">
      <p className="text-xs text-muted-foreground">Listed on{" "}
        {listedOn.map(([href, name], i) => <span key={href}>{i > 0 ? " · " : ""}<a href={href} target="_blank" rel="noopener" className="hover:underline">{name}</a></span>)}
      </p>
    </div>
  </footer>;
}
