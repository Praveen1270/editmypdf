import { PDFDocument } from "pdf-lib";

export interface AlternateMixInput {
  name: string;
  bytes: Uint8Array;
}

export interface AlternateMixOptions {
  reverseEvenFiles?: boolean;
  pagesPerStep?: number;
}

/**
 * Interleaves pages from 2 or more PDFs in turn (e.g., A1, B1, A2, B2...).
 */
export async function alternateMixPdfs(
  inputs: AlternateMixInput[],
  options: AlternateMixOptions = {},
  onProgress?: (current: number, total: number) => void
): Promise<{ bytes: Uint8Array; totalPages: number }> {
  if (inputs.length < 2) {
    throw new Error("Select at least 2 PDF files to interleave.");
  }

  const { reverseEvenFiles = false, pagesPerStep = 1 } = options;
  const step = Math.max(1, Math.floor(pagesPerStep));

  const loaded = await Promise.all(
    inputs.map(async (inp, idx) => {
      let doc: PDFDocument;
      try {
        doc = await PDFDocument.load(inp.bytes, { ignoreEncryption: false });
      } catch (err: any) {
        if (err?.message?.toLowerCase().includes("encrypt")) {
          throw new Error(`"${inp.name}" is password-protected. Please unlock it first.`);
        }
        throw err;
      }
      const indices = doc.getPageIndices();
      if (reverseEvenFiles && idx % 2 === 1) {
        indices.reverse();
      }
      return { doc, indices, cursor: 0 };
    })
  );

  const totalPages = loaded.reduce((sum, item) => sum + item.indices.length, 0);
  const outDoc = await PDFDocument.create();
  let copiedCount = 0;

  while (loaded.some((item) => item.cursor < item.indices.length)) {
    for (const item of loaded) {
      if (item.cursor >= item.indices.length) continue;
      const slice = item.indices.slice(item.cursor, item.cursor + step);
      const copied = await outDoc.copyPages(item.doc, slice);
      for (const page of copied) {
        outDoc.addPage(page);
        copiedCount++;
        onProgress?.(copiedCount, totalPages);
      }
      item.cursor += slice.length;
    }
  }

  const bytes = await outDoc.save({ useObjectStreams: true });
  return { bytes, totalPages };
}
