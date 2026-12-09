import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import ts from "typescript";
import core from "../lib/i18n/core.json";
import { LABEL_ATTRIBUTES, messageKey } from "../lib/i18n/messages";
import { APP_LANGUAGES, getAppLanguage } from "../lib/languages";
import { PDF_TOOLS } from "../lib/tools-data";

const output = "lib/i18n/catalogs";
const labelProps = new Set<string>([
  ...LABEL_ATTRIBUTES, "toolName", "description", "subtitle", "label", "buttonLabel", "downloadButtonLabel",
]);
const sourceData = [
  "lib/tools-data.ts", "lib/tools-new-entries.ts", "lib/tool-content.ts", "lib/tool-capabilities.ts",
  "lib/tool-runtime.ts", "lib/site-faq.ts", "lib/privacy-copy.ts",
];
const dataProperties = new Set(["name", "title", "description", "shortDesc", "desc", "label", "detail", "q", "a", "question", "answer", "features", "limitations"]);
const jsxEntities: Record<string, string> = { amp: "&", quot: '"', apos: "'", gt: ">", lt: "<", nbsp: "\u00a0" };

async function tsxFiles(directory: string) {
  const paths: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory() && entry.name !== "api" && entry.name !== "i18n") paths.push(...await tsxFiles(path));
    else if (entry.isFile() && entry.name.endsWith(".tsx")) paths.push(path);
  }
  return paths;
}

function humanText(value: string) {
  return messageKey(value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, name: string) => {
    if (name.startsWith("#")) {
      const numeric = name.slice(1);
      const code = numeric.startsWith("x") ? parseInt(numeric.slice(1), 16) : Number(numeric);
      return code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    }
    return jsxEntities[name] ?? entity;
  }));
}

async function collectMessages() {
  const result = new Set<string>();
  function add(raw: string) {
    const value = humanText(raw);
    if (/[a-z]{2}/i.test(value) && value.length < 2000 && !/^(https?:|\/|data:)/.test(value)) result.add(value);
  }

  for (const tool of PDF_TOOLS) {
    add(tool.name);
    add(tool.description);
    add(tool.shortDesc);
  }

  for (const path of [...await tsxFiles("app"), ...await tsxFiles("components"), ...sourceData]) {
    const file = ts.createSourceFile(path, await readFile(path, "utf8"), ts.ScriptTarget.Latest, true);
    const isData = sourceData.includes(path);
    function visit(node: ts.Node) {
      if (ts.isJsxText(node)) add(node.text);
      if (ts.isStringLiteralLike(node)) {
        let parent = node.parent;
        while (ts.isParenthesizedExpression(parent) ||
          (ts.isConditionalExpression(parent) && node !== parent.condition)) {
          parent = parent.parent;
        }
        const attribute = ts.isJsxExpression(parent) ? parent.parent : parent;
        if (ts.isJsxAttribute(attribute) && labelProps.has(attribute.name.getText(file))) add(node.text);
        if (ts.isJsxExpression(parent) && !ts.isJsxAttribute(parent.parent)) add(node.text);
        if (ts.isCallExpression(parent) && /^set(?:Error|Status|Progress|Notice|Message)/.test(parent.expression.getText(file))) add(node.text);
        if (isData) {
          const property = ts.isArrayLiteralExpression(parent) ? parent.parent : parent;
          if (ts.isPropertyAssignment(property) && dataProperties.has(property.name.getText(file))) add(node.text);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(file);
  }
  return [...result].sort();
}

const argument = process.argv[2];
const messages = await collectMessages();
if (argument === "--list") {
  console.log(JSON.stringify(messages, null, 2));
  process.exit(0);
}
const language = argument ? getAppLanguage(argument) : undefined;
if (argument && (!language || language.code === "en")) throw new Error("Choose a supported non-English locale.");
const key = process.env.GOOGLE_TRANSLATION_API_KEY;
if (!key) throw new Error("Set GOOGLE_TRANSLATION_API_KEY to generate interface catalogs.");

await mkdir(output, { recursive: true });
for (const locale of language ? [language] : APP_LANGUAGES) {
  if (locale.code === "en") continue;
  const path = join(output, `${locale.code}.json`);
  let existing: Record<string, string> = {};
  try {
    existing = JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const bundled = core[locale.code];
  const catalog = Object.fromEntries(messages.filter(message => Object.hasOwn(existing, message)).map(message => [message, existing[message]]));
  let batch: string[] = [];
  let size = 0;
  async function flush() {
    if (!batch.length) return;
    const response = await fetch("https://translation.googleapis.com/language/translate/v2", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key! },
      body: JSON.stringify({ q: batch, source: "en", target: locale.code, format: "text" }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`Cloud Translation returned HTTP ${response.status} for ${locale.code}.`);
    const result = await response.json();
    const translations = result.data?.translations;
    if (!Array.isArray(translations) || translations.length !== batch.length) throw new Error(`Incomplete translations for ${locale.code}.`);
    for (const [index, message] of batch.entries()) {
      const translation = translations[index]?.translatedText;
      if (typeof translation !== "string" || !translation.trim()) throw new Error(`Empty translation for ${locale.code}.`);
      catalog[message] = translation;
    }
    batch = [];
    size = 0;
  }
  for (const message of messages) {
    if (Object.hasOwn(bundled, message) || Object.hasOwn(catalog, message)) continue;
    if (batch.length >= 128 || size + message.length > 4500) await flush();
    batch.push(message);
    size += message.length;
  }
  await flush();
  const ordered = Object.fromEntries(Object.entries(catalog).sort(([left], [right]) => left.localeCompare(right, "en")));
  await writeFile(path, JSON.stringify(ordered, null, 2) + "\n", "utf8");
  console.log(`${locale.code}: ${Object.keys(catalog).length} additional interface translations`);
}
