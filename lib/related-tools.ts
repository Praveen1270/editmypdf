import { PDF_TOOLS, type ToolItem } from "./tools-data";

export function getRelatedTools(currentToolId: string, count = 4): ToolItem[] {
  const pool = PDF_TOOLS.filter((t) => !t.href.includes("?"));
  const current = PDF_TOOLS.find((t) => t.id === currentToolId);

  if (!current) {
    return pool.slice(0, count);
  }

  const picked: ToolItem[] = [];
  const seen = new Set<string>([currentToolId]);

  // Start with neighboring tools in the same category.
  const fullCluster = pool.filter(
    (t) => current.sidebarCategory && t.sidebarCategory === current.sidebarCategory
  );
  const startInSidebar = Math.max(
    0,
    fullCluster.findIndex((t) => t.id === currentToolId)
  );
  const maxSidebarPicks = Math.max(1, count - 1);
  for (let i = 0; i < fullCluster.length - 1 && picked.length < maxSidebarPicks; i++) {
    const candidate = fullCluster[(startInSidebar + i + 1) % fullCluster.length];
    if (!seen.has(candidate.id)) {
      seen.add(candidate.id);
      picked.push(candidate);
    }
  }

  // Fill the remaining slots from elsewhere in the directory.
  const idxInPool = Math.max(0, pool.findIndex((t) => t.id === currentToolId));
  for (let i = 1; i <= pool.length && picked.length < count; i++) {
    const candidate = pool[(idxInPool + i * 17) % pool.length];
    if (!seen.has(candidate.id)) {
      seen.add(candidate.id);
      picked.push(candidate);
    }
  }

  return picked;
}
