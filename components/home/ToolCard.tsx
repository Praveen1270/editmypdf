"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import type { ToolItem } from "@/lib/tools-data";
import { getToolIcon } from "@/lib/tool-icons";
import { toolCapability } from "@/lib/tool-capabilities";
import { isToolStarred, toggleStarredToolId } from "@/lib/storage";
import styles from "./catalog.module.css";

export function ToolCard({ tool }: { tool: ToolItem }) {
  const Icon = getToolIcon(tool.iconName);
  const capability = toolCapability(tool.id);
  const [starred, setStarred] = useState(false);
  useEffect(() => {
    const sync = () => setStarred(isToolStarred(tool.id));
    sync();
    window.addEventListener("editmypdf_starred_updated", sync);
    return () => window.removeEventListener("editmypdf_starred_updated", sync);
  }, [tool.id]);
  return <article className={styles.card}>
    <Link href={tool.href} prefetch={false}>
      <Icon size={21} aria-hidden="true"/>
      <h4>{tool.name}</h4>
      <p>{tool.shortDesc}</p>
      {capability && <small>{capability.label}</small>}
    </Link>
    <button type="button" aria-label={`${starred ? "Unstar" : "Star"} ${tool.name}`} aria-pressed={starred} onClick={() => setStarred(toggleStarredToolId(tool.id))}>
      <Star size={15} fill={starred ? "currentColor" : "none"}/>
    </button>
  </article>;
}
