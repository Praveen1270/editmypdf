/** Short utterances avoid browser speech limits and allow reliable pause/resume. */
export function speechChunks(text: string, maxLength = 1800): string[] {
  if (!Number.isInteger(maxLength) || maxLength < 2) throw new Error("Speech chunk size must be at least 2 characters.");
  const chunks: string[] = [];
  let rest = text.trim();
  while (rest.length > maxLength) {
    const prefix = rest.slice(0, maxLength);
    const boundary = Math.max(prefix.lastIndexOf(". "), prefix.lastIndexOf("! "), prefix.lastIndexOf("? "), prefix.lastIndexOf(" "));
    let end = boundary > maxLength / 2 ? boundary + 1 : maxLength;
    const code = rest.charCodeAt(end - 1); if (code >= 0xd800 && code <= 0xdbff) end--;
    chunks.push(rest.slice(0, end).trim()); rest = rest.slice(end).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}
