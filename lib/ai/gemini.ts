export interface ChatMessage { role: "user" | "model"; text: string; }

export async function streamGemini(
  apiKey: string,
  system: string,
  history: ChatMessage[],
  userMessage: string,
  onToken: (t: string) => void,
  signal?: AbortSignal
): Promise<void> {
  const contents = [
    ...history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    { role: "user", parts: [{ text: userMessage }] },
  ];
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents,
    generationConfig: { temperature: 0.3, maxOutputTokens: 2048 },
  };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Gemini error ${res.status}: ${txt.slice(0, 200)}`);
  }
  if (!res.body) throw new Error("The AI service returned an empty response.");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const emit = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === "[DONE]") return;
    const json = JSON.parse(payload);
    if (json.error) throw new Error(json.error.message || "AI request failed.");
    const candidate = json?.candidates?.[0];
    for (const part of candidate?.content?.parts || []) if (part.text) onToken(part.text);
    if (candidate?.finishReason === "MAX_TOKENS") throw new Error("The AI response reached its length limit. Use a smaller document or selection.");
    if (candidate?.finishReason === "SAFETY" || json.promptFeedback?.blockReason) throw new Error("The AI service could not process this request.");
  };
  try { while (true) {
    const { done, value } = await reader.read();
    if (done) { buffer += decoder.decode(); if (buffer.trim()) emit(buffer); break; }
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      emit(line);
    }
  } } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}

export async function extractPdfTextForContext(pdfBytes: Uint8Array, signal?: AbortSignal): Promise<string> {
  const { getPdfJs } = await import("../pdf/pdf-loader");
  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await task.promise;
  const totalPages = doc.numPages;
  const out: string[] = [];
  try {
  for (let p = 1; p <= totalPages; p++) {
    signal?.throwIfAborted();
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const text = (tc.items as any[]).map((i) => i.str).join(" ");
    out.push(`[Page ${p}]\n${text}`);
  }
  return out.join("\n\n");
  } finally { await doc.destroy(); }
}
