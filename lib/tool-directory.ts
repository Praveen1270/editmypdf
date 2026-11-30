import { PDF_TOOLS, SIDEBAR_CATEGORIES, type SidebarCategoryId } from "./tools-data";

export function getToolById(id: string) {
  return PDF_TOOLS.find(tool => tool.id === id);
}

export function getToolDirectoryGroups(query: string, category: SidebarCategoryId | "all" = "all") {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return SIDEBAR_CATEGORIES.filter(group => category === "all" || category === group.id)
    .map(group => ({
      ...group,
      tools: PDF_TOOLS.filter(tool => {
        if (tool.sidebarCategory !== group.id) return false;
        const searchable = [
          tool.name, tool.description, tool.shortDesc, group.label, ...tool.keywords, ...tool.supportedFileTypes,
        ].join(" ").toLowerCase();
        return terms.every(term => searchable.includes(term));
      }),
    }))
    .filter(group => group.tools.length);
}
