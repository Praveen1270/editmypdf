import { PDF_TOOLS, SIDEBAR_CATEGORIES, type SidebarCategoryId, type ToolItem } from "./tools-data";
import { type Messages, translateLabel } from "./i18n/messages";

export function getToolById(id: string) {
  return PDF_TOOLS.find(tool => tool.id === id);
}

export function matchesToolQuery(tool: ToolItem, group: string, terms: string[], messages: Messages) {
  if (!terms.length) return true;
  const labels = [tool.name, tool.description, tool.shortDesc, group];
  const localized = labels.map(label => translateLabel(messages, label));
  const searchable = [...labels, ...localized, ...tool.keywords, ...tool.supportedFileTypes].join(" ").toLowerCase();
  return terms.every(term => searchable.includes(term));
}

export function getToolDirectoryGroups(query: string, category: SidebarCategoryId | "all" = "all", messages: Messages = {}) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return SIDEBAR_CATEGORIES.filter(group => category === "all" || category === group.id)
    .map(group => ({
      ...group,
      tools: PDF_TOOLS.filter(tool => tool.sidebarCategory === group.id && matchesToolQuery(tool, group.label, terms, messages)),
    }))
    .filter(group => group.tools.length);
}
