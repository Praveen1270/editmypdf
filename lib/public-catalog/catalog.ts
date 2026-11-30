import { SITE_CONFIG } from "../site-config";
import { toolCapability } from "../tool-capabilities";
import { getToolById, getToolDirectoryGroups } from "../tool-directory";
import { PDF_TOOLS, POPULAR_TOOLS, getSidebarCategoryLabel, type ToolItem } from "../tools-data";

export const SEARCH_LIMIT = 25;
export const SEARCH_DEFAULT = 10;

export class CatalogError extends Error {
  constructor(public readonly code: "invalid_input" | "not_found", message: string) {
    super(message);
  }
}

function toolCard(tool: ToolItem) {
  return {
    id: tool.id,
    name: tool.name,
    url: new URL(tool.href, SITE_CONFIG.url).href,
    description: tool.shortDesc,
    category: getSidebarCategoryLabel(tool.sidebarCategory),
    processingLabel: toolCapability(tool.id)?.label ?? null,
  };
}

const text = { type: "string" } as const;
const toolCardSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "name", "url", "description", "category", "processingLabel"],
  properties: {
    id: text,
    name: text,
    url: { ...text, format: "uri" },
    description: text,
    category: text,
    processingLabel: { type: ["string", "null"] },
  },
};
const cards = { type: "array", maxItems: SEARCH_LIMIT, items: toolCardSchema };

interface Field {
  type: "string" | "integer";
  description: string;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  default?: number;
}

interface Operation {
  name: string;
  path: string;
  description: string;
  fields: Record<string, Field>;
  pathField?: string;
  outputSchema: Record<string, unknown>;
  run: (args: Record<string, unknown>) => Record<string, unknown>;
}

export const CATALOG_OPERATIONS = [
  {
    name: "search_tools",
    path: "/v1/tools",
    description: "Search the live public EditMyPDF tool directory. Defaults to 10 results and accepts up to 25.",
    fields: {
      query: { type: "string", maxLength: 120, description: "Words to match in the public tool directory." },
      limit: { type: "integer", minimum: 1, maximum: SEARCH_LIMIT, default: SEARCH_DEFAULT, description: "Maximum number of results to return." },
    },
    outputSchema: {
      type: "object", additionalProperties: false, required: ["total", "items"],
      properties: { total: { type: "integer", minimum: 0 }, items: cards },
    },
    run: ({ query, limit }) => {
      const matches = getToolDirectoryGroups(String(query ?? "")).flatMap(group => group.tools);
      return { total: matches.length, items: matches.slice(0, Number(limit)).map(toolCard) };
    },
  },
  {
    name: "get_tool",
    path: "/v1/tools/{id}",
    pathField: "id",
    description: "Get one live public EditMyPDF tool directory entry by its stable ID. Use its URL to open the tool page.",
    fields: { id: { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", description: "Tool ID returned by search, such as merge." } },
    outputSchema: toolCardSchema,
    run: ({ id }) => {
      const tool = typeof id === "string" ? getToolById(id) : undefined;
      if (!tool) throw new CatalogError("not_found", "This tool ID does not exist.");
      return toolCard(tool);
    },
  },
  {
    name: "get_catalog_summary",
    path: "/v1/catalog-summary",
    description: "Get the live public tool count and the homepage’s ordered Popular Tools list, capped at 25.",
    fields: {},
    outputSchema: {
      type: "object", additionalProperties: false, required: ["totalTools", "popularTools"],
      properties: { totalTools: { type: "integer", minimum: 0 }, popularTools: cards },
    },
    run: () => ({ totalTools: PDF_TOOLS.length, popularTools: POPULAR_TOOLS.slice(0, SEARCH_LIMIT).map(toolCard) }),
  },
] as const satisfies readonly Operation[];

export type CatalogOperationName = (typeof CATALOG_OPERATIONS)[number]["name"];

export function inputSchema(operation: Operation) {
  return {
    type: "object",
    additionalProperties: false,
    properties: operation.fields,
    ...(operation.pathField ? { required: [operation.pathField] } : {}),
  };
}

export function asObject(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

export function runCatalogOperation(operation: Operation, input: unknown, fromQuery = false) {
  const supplied = asObject(input);
  if (!supplied || Object.keys(supplied).some(key => !Object.hasOwn(operation.fields, key))) {
    throw new CatalogError("invalid_input", "Supply only the documented arguments.");
  }

  const args: Record<string, unknown> = {};
  for (const [name, field] of Object.entries(operation.fields)) {
    const raw = supplied[name];
    if (raw === undefined && name !== operation.pathField) {
      args[name] = field.default;
      continue;
    }
    const value = fromQuery && field.type === "integer" && typeof raw === "string" && /^\d+$/.test(raw)
      ? Number(raw)
      : raw;
    const valid = field.type === "integer"
      ? typeof value === "number" && Number.isSafeInteger(value) &&
        value >= (field.minimum ?? -Infinity) && value <= (field.maximum ?? Infinity)
      : typeof value === "string" && value.length >= (field.minLength ?? 0) &&
        value.length <= (field.maxLength ?? Infinity) && (!field.pattern || new RegExp(field.pattern).test(value));
    if (!valid) throw new CatalogError("invalid_input", `Invalid ${name}. ${field.description}`);
    args[name] = value;
  }
  return operation.run(args);
}
