import { chunkTranslationText } from "./translate";
import { streamGemini } from "./gemini";

export async function summarizeDocument(apiKey: string, text: string, mode: "quick" | "bullets" | "detailed", onToken: (text: string) => void, signal?: AbortSignal) {
  if (!text.trim()) throw new Error("No selectable text was found. Run OCR first for scanned documents.");
  const prompt = { quick: "Write a 3–5 sentence overview.", bullets: "Write 8–12 key bullet points.", detailed: "Write a detailed section-by-section summary." }[mode];
  const chunks = chunkTranslationText(text, 60000);
  const notes: string[] = [];
  for (let i = 0; i < chunks.length; i++) {
    signal?.throwIfAborted();
    let summary = "";
    const streamDirectly = chunks.length === 1 || mode === "detailed";
    if (streamDirectly && chunks.length > 1) onToken(`\n\nSection ${i + 1} of ${chunks.length}\n\n`);
    await streamGemini(apiKey, `Summarize only the supplied document content. ${prompt}`, [], chunks[i], token => { summary += token; if (streamDirectly) onToken(token); }, signal);
    if (!summary.trim()) throw new Error("The AI service returned no summary.");
    notes.push(summary);
  }
  if (chunks.length > 1 && mode !== "detailed") {
    let merged = notes.join("\n\n");
    for (let level = 0; new TextEncoder().encode(merged).length > 60000; level++) {
      if (level >= 6) throw new Error("This document is too large to combine into a short summary. Use Detailed mode.");
      const reduced: string[] = [];
      for (const chunk of chunkTranslationText(merged, 60000)) {
        let summary = "";
        await streamGemini(apiKey, "Condense these section summaries while retaining their key facts.", [], chunk, t => { summary += t; }, signal);
        if (!summary.trim()) throw new Error("The AI service returned no summary.");
        reduced.push(summary);
      }
      merged = reduced.join("\n\n");
    }
    await streamGemini(apiKey, `Combine these document section summaries into one coherent answer. ${prompt}`, [], merged, onToken, signal);
  }
}
