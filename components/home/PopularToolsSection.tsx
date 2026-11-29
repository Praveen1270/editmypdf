import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { POPULAR_TOOLS } from "@/lib/tools-data";
import { getToolIcon } from "@/lib/tool-icons";
import styles from "./catalog.module.css";

export function PopularToolsSection() {
  return <section aria-labelledby="popular-heading" className={styles.popular}>
    <h2 id="popular-heading">Popular tools</h2>
    <div>{POPULAR_TOOLS.map(tool => {
      const Icon = getToolIcon(tool.iconName);
      return <Link key={tool.id} href={tool.href} prefetch={false}><Icon size={20}/><span>{tool.name}</span><ArrowUpRight size={15}/></Link>;
    })}</div>
  </section>;
}
