import { track } from "@vercel/analytics";

const sources = new Map([
  ["chatgpt.com", "ChatGPT"], ["chat.openai.com", "ChatGPT"], ["openai", "ChatGPT"],
  ["claude.ai", "Claude"], ["perplexity.ai", "Perplexity"], ["gemini.google.com", "Gemini"],
  ["copilot.microsoft.com", "Copilot"],
]);

export function assistantSource(search: string, referrer: string) {
  const tag = new URLSearchParams(search).get("utm_source")?.toLowerCase();
  if (tag && sources.has(tag)) return sources.get(tag)!;
  try {
    return sources.get(new URL(referrer).hostname.replace(/^www\./, "")) ?? "Other";
  } catch {
    return "Unknown";
  }
}

let source: string | undefined;
export function recordLanding() {
  source ??= assistantSource(location.search, document.referrer);
}

export function trackExport(tool: "edit" | "merge" | "compress") {
  // Only the Vercel analytics mount enables events. No file details or raw URLs.
  if (source) track("PDF export", { tool, source });
}
