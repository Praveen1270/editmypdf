import { summarizeLocally, type SummaryLength } from "./local-summary";

self.onmessage = ({ data }: MessageEvent<{ text: string; mode: SummaryLength }>) => {
  try {
    self.postMessage({ summary: summarizeLocally(data.text, data.mode) });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "Could not summarize this text." });
  }
};
