"use client";

import { useContext, useEffect, useState } from "react";
import { UiMessages } from "@/components/i18n/UiMessages";
import { Search } from "lucide-react";
import { PDF_TOOLS, SIDEBAR_CATEGORIES, type SidebarCategoryId } from "@/lib/tools-data";
import { getToolDirectoryGroups } from "@/lib/tool-directory";
import { ToolCard } from "./ToolCard";
import styles from "./catalog.module.css";

export function ToolDirectory() {
  const [category, setCategory] = useState<SidebarCategoryId | "all">("all");
  const [query, setQuery] = useState("");
  const messages = useContext(UiMessages);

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

  const groups = getToolDirectoryGroups(query, category, messages);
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
        {groups.map(group => <section id={"tools-" + group.id} key={group.id} className={styles.group}>
          <h3>{group.label} <small>{group.tools.length}</small></h3>
          <div className={styles.grid}>{group.tools.map(tool => <ToolCard key={tool.id} tool={tool}/>)}</div>
        </section>)}
        {!count && <div className={styles.empty}><h3>No matching tools</h3><p>Try another search or category.</p><button className="primary-button" onClick={() => {setQuery(""); setCategory("all");}}>Clear filters</button></div>}
      </div>
    </div>
  </section>;
}
