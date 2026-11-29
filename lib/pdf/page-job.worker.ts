import type { PageJob, PageJobEvent } from "./page-job";
import { organizePdf } from "./organize";
import { mergePDFs } from "./merge";
import { resizePdfPages } from "./resize";

const send = (event: PageJobEvent, transfer: Transferable[] = []) => self.postMessage(event, { transfer });
self.onmessage = async ({ data }: MessageEvent<PageJob>) => {
  try {
    const progress = (current: number, total: number) => send({ kind: "progress", current, total });
    let bytes: Uint8Array;
    if (data.kind === "organize") {
      bytes = await organizePdf(data.bytes, data.pages, progress);
    } else {
      const { files, size } = data;
      if (size !== "original") {
        for (const [index, file] of files.entries()) {
          file.bytes = await resizePdfPages(file.bytes, { pageSize: size });
          progress(index + 1, files.length * 2);
        }
      }
      bytes = await mergePDFs(files, (current, total) => {
        progress(size === "original" ? current : total + current, size === "original" ? total : total * 2);
      });
    }
    send({ kind: "done", bytes }, [bytes.buffer as ArrayBuffer]);
  } catch (error) {
    send({ kind: "error", message: error instanceof Error ? error.message : "Could not process the PDF." });
  }
};
