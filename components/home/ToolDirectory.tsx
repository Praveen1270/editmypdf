"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { PDF_TOOLS, SIDEBAR_CATEGORIES, type SidebarCategoryId } from "@/lib/tools-data";
import { ToolCard } from "./ToolCard";
import styles from "./catalog.module.css";

export function ToolDirectory() {
  const [category, setCategory] = useState<SidebarCategoryId | "all">("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const sync = () => {
      const id = window.location.hash.slice(1);
      const target = SIDEBAR_CATEGORIES.find(group => id === "tools-" + group.id);
      if (!target && id !== "tools") return;
      setCategory(target?.id ?? "all");
      setQuery("");
      document.getElementById("tools")?.scrollIntoView();
    };
    const initialQuery = new URLSearchParams(window.location.search).get("q");
    if (initialQuery && !window.location.hash) {
      setQuery(initialQuery);
      document.getElementById("tools")?.scrollIntoView();
    } else sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("catalog-navigate", sync);
    return () => { window.removeEventListener("hashchange", sync); window.removeEventListener("catalog-navigate", sync); };
  }, []);

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const groups = SIDEBAR_CATEGORIES.filter(group => category === "all" || category === group.id).map(group => ({
    ...group, tools: PDF_TOOLS.filter(tool => {
      if (tool.sidebarCategory !== group.id) return false;
      const searchable = [tool.name, tool.description, tool.shortDesc, group.label, ...tool.keywords, ...tool.supportedFileTypes].join(" ").toLowerCase();
      return terms.every(term => searchable.includes(term));
    }),
  })).filter(group => group.tools.length);
  const count = groups.reduce((total, group) => total + group.tools.length, 0);

  return <section id="tools" className={styles.directory} aria-labelledby="directory-title">
    <div className={styles.directoryBar}>
      <h2 id="directory-title">Tool directory</h2>
      <label className={styles.search}><Search size={18}/><input type="search" aria-label="Filter tools" placeholder="Search by task or file type" value={query} onChange={e => setQuery(e.target.value)}/></label>
    </div>
    <div className={styles.browser}>
      <div className={styles.categoryList}>
        <label htmlFor="mobile-category" className={styles.mobileCategory}>Category
          <select id="mobile-category" aria-label="Category" value={category} onChange={e => setCategory(e.target.value as typeof category)}>
            <option value="all">All tools</option>
            {SIDEBAR_CATEGORIES.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
          </select>
        </label>
        <nav aria-label="Filter by category">
          <button type="button" aria-pressed={category === "all"} onClick={() => setCategory("all")}>All tools <small>{PDF_TOOLS.length}</small></button>
          {SIDEBAR_CATEGORIES.map(group => <button key={group.id} type="button" aria-pressed={category === group.id} onClick={() => setCategory(group.id)}>{group.label}</button>)}
        </nav>
      </div>
      <div className="min-w-0">
        <span role="status" className="sr-only">{count} tools found</span>
        {groups.map(group => <section key={group.id} className={styles.group}>
          <h3>{group.label} <small>{group.tools.length}</small></h3>
          <div className={styles.grid}>{group.tools.map(tool => <ToolCard key={tool.id} tool={tool}/>)}</div>
        </section>)}
        {!count && <div className={styles.empty}><h3>No matching tools</h3><p>Try another search or category.</p><button className="primary-button" onClick={() => {setQuery(""); setCategory("all");}}>Clear filters</button></div>}
      </div>
    </div>
  </section>;
}
