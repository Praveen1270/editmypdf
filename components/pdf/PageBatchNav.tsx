import { PREVIEW_BATCH } from "./usePageThumbnails";

export function PageBatchNav({ start, count, change }: { start: number; count: number; change: (value: number) => void }) {
  if (count <= PREVIEW_BATCH) return null;
  return (
    <nav aria-label="Page preview groups" className="my-3 flex flex-wrap items-center justify-between gap-2 text-xs">
      <button type="button" disabled={!start} onClick={() => change(start - PREVIEW_BATCH)}
        className="rounded-lg border border-border px-3 disabled:opacity-40">Previous pages</button>
      <span role="status">Pages {start + 1}–{Math.min(start + PREVIEW_BATCH, count)} of {count}</span>
      <button type="button" disabled={start + PREVIEW_BATCH >= count} onClick={() => change(start + PREVIEW_BATCH)}
        className="rounded-lg border border-border px-3 disabled:opacity-40">Next pages</button>
    </nav>
  );
}
