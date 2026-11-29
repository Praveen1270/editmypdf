import { MAIN_PDF_TOOLS, PDF_TOOLS, type ToolItem } from "./tools-data";

/**
 * Computes deterministic, topically balanced related tools for any tool ID.
 * Rotates through the tool's sidebar/category cluster so every tool in the
 * 73-tool catalog receives inbound contextual links instead of only linking
 * to the top 4 entries in the array.
 */
export function getRelatedTools(currentToolId: string, count = 4): ToolItem[] {
  const pool = MAIN_PDF_TOOLS.filter((t) => !t.href.includes("?"));
  const current = PDF_TOOLS.find((t) => t.id === currentToolId);

  if (!current) {
    return pool.slice(0, count);
  }

  const picked: ToolItem[] = [];
  const seen = new Set<string>([currentToolId]);

  // 1. Rotate circularly through up to (count - 1) same sidebarCategory siblings
  const sameSidebar = pool.filter(
    (t) =>
      current.sidebarCategory &&
      t.sidebarCategory === current.sidebarCategory &&
      t.id !== currentToolId
  );
  const fullCluster = pool.filter(
    (t) => current.sidebarCategory && t.sidebarCategory === current.sidebarCategory
  );
  const startInSidebar = Math.max(
    0,
    fullCluster.findIndex((t) => t.id === currentToolId)
  );
  const maxSidebarPicks = Math.max(1, count - 1);
  for (let i = 0; i < sameSidebar.length && picked.length < maxSidebarPicks; i++) {
    const candidate = sameSidebar[(startInSidebar + i) % sameSidebar.length];
    if (!seen.has(candidate.id)) {
      seen.add(candidate.id);
      picked.push(candidate);
    }
  }

  // 3. Always include cross-cluster neighbor(s) via coprime stride over 73 tools so small clusters aren't isolated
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
