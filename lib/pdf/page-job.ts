import type { OrganizedPageItem } from "./organize";

export type PageJob =
  | { kind: "organize"; bytes: Uint8Array; pages: OrganizedPageItem[] }
  | { kind: "merge"; files: { bytes: Uint8Array; name: string }[]; size: "original" | "a4" | "letter" };

export type PageJobEvent =
  | { kind: "progress"; current: number; total: number }
  | { kind: "done"; bytes: Uint8Array }
  | { kind: "error"; message: string };

// Keep source bytes in the workspace so cancellation can be retried immediately.
export function runPageJob(job: PageJob, signal: AbortSignal, progress: (value: { current: number; total: number }) => void) {
  return new Promise<Uint8Array>((resolve, reject) => {
    if (signal.aborted) throw new DOMException("Processing cancelled.", "AbortError");
    const worker = new Worker(new URL("./page-job.worker.ts", import.meta.url));
    const cleanup = () => { worker.terminate(); signal.removeEventListener("abort", abort); };
    const abort = () => { cleanup(); reject(new DOMException("Processing cancelled.", "AbortError")); };
    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = ({ data }: MessageEvent<PageJobEvent>) => {
      if (data.kind === "progress") { progress(data); return; }
      cleanup();
      if (data.kind === "done") resolve(data.bytes);
      else reject(new Error(data.message));
    };
    worker.onerror = () => { cleanup(); reject(new Error("The PDF worker stopped. Try a smaller document.")); };
    try { worker.postMessage(job); } catch (err) { cleanup(); reject(err); }
  });
}
