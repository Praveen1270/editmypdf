import { streamGemini } from "./gemini";
import { DOCUMENT_LANGUAGES } from "../languages";

/** MyMemory limits query size in UTF-8 bytes, including multibyte scripts. */
export function chunkTranslationText(text: string, maxBytes = 450): string[] {
  if (!Number.isInteger(maxBytes) || maxBytes < 4) throw new Error("Translation chunk size must be at least 4 bytes.");
  const encoder = new TextEncoder(), chunks: string[] = [];
  let chunk = "", size = 0;
  for (const char of text) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > maxBytes) { chunks.push(chunk); chunk = ""; size = 0; }
    chunk += char; size += bytes;
  }
  if (chunk) chunks.push(chunk);
  return chunks;
}

export async function translateText(text: string, source: string, target: string, apiKey = "", signal?: AbortSignal): Promise<string> {
  if (!text.trim()) return text;
  signal?.throwIfAborted();
  if (source === target) return text;
  if (apiKey.trim()) {
    const targetName = DOCUMENT_LANGUAGES.find(language => language.code === target)?.name ?? target;
    const sourceName = DOCUMENT_LANGUAGES.find(language => language.code === source)?.name;
    let result = "";
    await streamGemini(apiKey.trim(), `Translate all supplied text ${sourceName ? `from ${sourceName} ` : ""}into ${targetName}. Preserve paragraph breaks. Return only the translation.`, [], text, token => { result += token; }, signal);
    if (!result.trim()) throw new Error("The translation service returned no text. Please retry.");
    return result;
  }
  if (source === "auto") throw new Error("Select the source language for free translation, or use a Gemini key for language detection.");
  const translated: string[] = [];
  for (const chunk of chunkTranslationText(text)) {
    if (!chunk.trim()) { translated.push(chunk); continue; }
    const url = new URL("https://api.mymemory.translated.net/get");
    url.searchParams.set("q", chunk); url.searchParams.set("langpair", `${source}|${target}`);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Translation failed (${response.status}). Please retry later.`);
    const data = await response.json();
    if (Number(data.responseStatus) !== 200 || !data.responseData?.translatedText) {
      const detail = data.responseDetails || "The free service returned no translation.";
      throw new Error(`${detail} If this language pair is unavailable, try with a Gemini key.`);
    }
    translated.push(data.responseData.translatedText);
  }
  return translated.join("");
}
