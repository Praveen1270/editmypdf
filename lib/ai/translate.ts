import { streamGemini } from "./gemini";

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
  if (apiKey.trim()) {
    let result = "";
    await streamGemini(apiKey.trim(), `Translate all supplied text into ${target}. Preserve paragraph breaks. Return only the translation.`, [], text, token => { result += token; }, signal);
    if (!result.trim()) throw new Error("The translation service returned no text. Please retry.");
    return result;
  }
  if (source === "auto") throw new Error("Select the source language for free translation, or use a Gemini key for language detection.");
  if (source === target) return text;
  const translated: string[] = [];
  for (const chunk of chunkTranslationText(text)) {
    if (!chunk.trim()) { translated.push(chunk); continue; }
    const url = new URL("https://api.mymemory.translated.net/get");
    url.searchParams.set("q", chunk); url.searchParams.set("langpair", `${source}|${target}`);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Translation failed (${response.status}). Please retry later.`);
    const data = await response.json();
    if (Number(data.responseStatus) !== 200 || !data.responseData?.translatedText) throw new Error(data.responseDetails || "Translation service returned no translation. Please retry later.");
    translated.push(data.responseData.translatedText);
  }
  return translated.join("");
}
