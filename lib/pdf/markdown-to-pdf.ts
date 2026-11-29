import MarkdownIt from "markdown-it";
import { htmlToPdf } from "./html-to-pdf";
export interface MarkdownToPdfOptions {
  title?: string; fontSize?: number; pageSize?: "a4" | "letter";
  theme?: "github" | "serif" | "compact"; margin?: number;
}
export async function markdownToPdf(md: string, options: MarkdownToPdfOptions = {}): Promise<Uint8Array> {
  const parser = new MarkdownIt({ html: false, breaks: true, linkify: true });
  return htmlToPdf(parser.render(md), { ...options, fontSize: options.fontSize ?? (options.theme === "compact" ? 9 : 11) });
}
