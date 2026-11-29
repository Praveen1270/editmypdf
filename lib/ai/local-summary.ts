export type SummaryLength = "quick" | "bullets" | "detailed";

const stopWords = new Set("and are but can for from had has have into its more that the their there these they this was were will with would".split(" "));

/** Rank distinct sentences by recurring terms and return excerpts in reading order. */
export function summarizeLocally(text: string, mode: SummaryLength): string {
  const body = text.replace(/^\[Page \d+\]\s*$/gm, "").trim();
  if (!body) throw new Error("No searchable text found. Run OCR on this PDF first.");
  if (body.length > 4_000_000) throw new Error("This document is too long. Split it into sections and try again.");

  const sentences = Array.from(new Set(
    (body.match(/[^.!?।。！？\n]+[.!?।。！？]*|[^\s]/gu) || [])
      .map(sentence => sentence.trim()).filter(sentence => /[\p{L}\p{N}]/u.test(sentence))
  ));
  if (!sentences.length) throw new Error("No readable sentences found. Try a PDF with selectable text.");
  const counts = new Map<string, number>();
  const terms = sentences.map(sentence => {
    const words = new Set((sentence.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [])
      .filter(word => word.length > 2 && !stopWords.has(word)));
    for (const word of words) counts.set(word, (counts.get(word) || 0) + 1);
    return words;
  });
  const ranked = terms.map((words, index) => {
    let score = 0;
    for (const word of words) score += Math.log(counts.get(word)!);
    return { index, score: score / Math.sqrt(Math.max(1, words.size)) };
  });
  const limit = { quick: 4, bullets: 10, detailed: 18 }[mode];
  return ranked.sort((a, b) => b.score - a.score || a.index - b.index).slice(0, limit)
    .sort((a, b) => a.index - b.index)
    .map(({ index }) => (mode === "bullets" ? "• " : "") + sentences[index])
    .join(mode === "quick" ? " " : "\n\n");
}
