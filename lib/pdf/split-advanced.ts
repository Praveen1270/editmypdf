import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import { getPdfJs } from "./pdf-loader";

export interface SplitSectionPreview {
  title: string;
  startPage: number; // 1-based
  endPage: number; // 1-based
}

export async function findTextSplitPoints(
  pdfBytes: Uint8Array,
  query: string,
  options: { caseSensitive?: boolean; useRegex?: boolean } = {}
): Promise<SplitSectionPreview[]> {
  const { caseSensitive = false, useRegex = false } = options;
  if (!query.trim()) return [];

  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await task.promise;
  const totalPages = doc.numPages;
  const startPages: number[] = [];

  try {
    const regex = useRegex
      ? new RegExp(query, caseSensitive ? "" : "i")
      : null;

    for (let p = 1; p <= totalPages; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const text = (tc.items as any[]).map((i) => i.str || "").join(" ");
      const matched = regex
        ? regex.test(text)
        : caseSensitive
        ? text.includes(query)
        : text.toLowerCase().includes(query.toLowerCase());
      if (matched) startPages.push(p);
    }
  } finally {
    await doc.destroy();
  }

  if (startPages.length === 0) return [];
  const points = startPages[0] === 1 ? startPages : [1, ...startPages];

  return points.map((start, i) => ({
    title: `part-${String(i + 1).padStart(2, "0")}`,
    startPage: start,
    endPage: i + 1 < points.length ? points[i + 1] - 1 : totalPages,
  }));
}

export async function findBookmarkSplitPoints(
  pdfBytes: Uint8Array,
  maxLevel: 1 | 2 = 1
): Promise<SplitSectionPreview[]> {
  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await task.promise;
  const totalPages = doc.numPages;

  try {
    const outline = await doc.getOutline();
    if (!outline || outline.length === 0) return [];

    const entries: { title: string; page: number }[] = [];

    const resolveItem = async (item: any, level: number) => {
      if (level > maxLevel) return;
      let pageIdx = -1;
      try {
        if (typeof item.dest === "string") {
          const dest = await doc.getDestination(item.dest);
          if (dest?.[0] != null) pageIdx = typeof dest[0] === "number" ? dest[0] : await doc.getPageIndex(dest[0]);
        } else if (Array.isArray(item.dest) && item.dest[0] != null) {
          pageIdx = typeof item.dest[0] === "number" ? item.dest[0] : await doc.getPageIndex(item.dest[0]);
        }
      } catch {
        /* ignore unresolvable destination */
      }
      if (Number.isInteger(pageIdx) && pageIdx >= 0 && pageIdx < totalPages) {
        entries.push({
          title: (item.title || `Section ${entries.length + 1}`).trim(),
          page: pageIdx + 1,
        });
      }
      if (level < maxLevel && Array.isArray(item.items)) {
        for (const child of item.items) {
          await resolveItem(child, level + 1);
        }
      }
    };

    for (const item of outline) {
      await resolveItem(item, 1);
    }

    if (entries.length === 0) return [];
    entries.sort((a, b) => a.page - b.page);

    // Deduplicate identical start pages
    const unique: { title: string; page: number }[] = [];
    for (const e of entries) {
      if (unique.length === 0 || unique[unique.length - 1].page !== e.page) {
        unique.push(e);
      }
    }

    // Keep introductory pages before the first bookmark instead of dropping them.
    if (unique[0].page > 1) unique.unshift({ title: "Introduction", page: 1 });
    return unique.map((entry, idx) => ({
      title: entry.title,
      startPage: entry.page,
      endPage: idx + 1 < unique.length ? unique[idx + 1].page - 1 : totalPages,
    }));
  } finally {
    await doc.destroy();
  }
}

export async function exportSplitSectionsZip(
  pdfBytes: Uint8Array,
  sections: SplitSectionPreview[],
  baseFilename: string
): Promise<Uint8Array> {
  if (sections.length === 0) {
    throw new Error("No sections selected to export.");
  }
  const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
  const zip = new JSZip();
  const base = baseFilename.replace(/\.pdf$/i, "");

  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    if (!Number.isInteger(sec.startPage) || !Number.isInteger(sec.endPage) ||
        sec.startPage < 1 || sec.endPage < sec.startPage || sec.endPage > srcDoc.getPageCount()) {
      throw new Error(`Invalid page range for section ${i + 1}.`);
    }
    const indices: number[] = [];
    for (let p = sec.startPage; p <= sec.endPage; p++) {
      indices.push(p - 1);
    }
    if (indices.length === 0) continue;
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(srcDoc, indices);
    copied.forEach((p) => outDoc.addPage(p));
    const safeTitle = sec.title.replace(/[\\/:*?"<>|]/g, "_").slice(0, 48) || `part-${i + 1}`;
    const filename = `${base}-${String(i + 1).padStart(2, "0")}-${safeTitle}.pdf`;
    zip.file(filename, await outDoc.save({ useObjectStreams: true }));
  }

  return await zip.generateAsync({ type: "uint8array" });
}

export async function splitPdfInHalf(
  pdfBytes: Uint8Array,
  mode: "midpoint" | "slice-vertical" | "slice-horizontal",
  baseFilename: string
): Promise<{ type: "pdf" | "zip"; bytes: Uint8Array; filename: string; notes: string }> {
  const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
  const total = srcDoc.getPageCount();
  const base = baseFilename.replace(/\.pdf$/i, "");

  if (mode === "midpoint") {
    if (total < 2) {
      throw new Error("Document needs at least 2 pages to split at the midpoint.");
    }
    const mid = Math.ceil(total / 2);
    const part1 = await PDFDocument.create();
    const part2 = await PDFDocument.create();
    const c1 = await part1.copyPages(
      srcDoc,
      Array.from({ length: mid }, (_, i) => i)
    );
    const c2 = await part2.copyPages(
      srcDoc,
      Array.from({ length: total - mid }, (_, i) => mid + i)
    );
    c1.forEach((p) => part1.addPage(p));
    c2.forEach((p) => part2.addPage(p));

    const zip = new JSZip();
    zip.file(`${base}-part1-pages-1-${mid}.pdf`, await part1.save({ useObjectStreams: true }));
    zip.file(`${base}-part2-pages-${mid + 1}-${total}.pdf`, await part2.save({ useObjectStreams: true }));
    return {
      type: "zip",
      bytes: await zip.generateAsync({ type: "uint8array" }),
      filename: `${base}-halves.zip`,
      notes: `Split into 2 parts: pages 1–${mid} and pages ${mid + 1}–${total}.`,
    };
  }

  // Slice every page down the middle (2-up spread -> 2 single pages per sheet)
  const outDoc = await PDFDocument.create();
  for (let i = 0; i < total; i++) {
    // Separate copy operations are required: repeated indices in one copyPages
    // call share the same underlying page dictionary, so changing one crop
    // would otherwise change both halves.
    const [firstHalf] = await outDoc.copyPages(srcDoc, [i]);
    const [secondHalf] = await outDoc.copyPages(srcDoc, [i]);
    const box = firstHalf.getCropBox() || firstHalf.getMediaBox();
    const { x, y, width, height } = box;

    const angle = ((firstHalf.getRotation().angle % 360) + 360) % 360;
    const vertical = mode === "slice-vertical";
    const cutAlongX = vertical !== (angle === 90 || angle === 270);
    const firstIsLow = vertical ? angle < 180 : angle === 90 || angle === 180;
    const lowHalf = firstIsLow ? firstHalf : secondHalf;
    const highHalf = firstIsLow ? secondHalf : firstHalf;
    if (cutAlongX) {
      const halfW = width / 2;
      lowHalf.setCropBox(x, y, halfW, height);
      lowHalf.setMediaBox(x, y, halfW, height);
      highHalf.setCropBox(x + halfW, y, halfW, height);
      highHalf.setMediaBox(x + halfW, y, halfW, height);
    } else {
      const halfH = height / 2;
      highHalf.setCropBox(x, y + halfH, width, halfH);
      highHalf.setMediaBox(x, y + halfH, width, halfH);
      lowHalf.setCropBox(x, y, width, halfH);
      lowHalf.setMediaBox(x, y, width, halfH);
    }

    outDoc.addPage(firstHalf);
    outDoc.addPage(secondHalf);
  }

  return {
    type: "pdf",
    bytes: await outDoc.save({ useObjectStreams: true }),
    filename: `${base}-sliced.pdf`,
    notes: `Sliced ${total} spread page(s) into ${total * 2} individual pages.`,
  };
}

export interface SizePartResult {
  filename: string;
  pageRange: string;
  bytes: Uint8Array;
  sizeBytes: number;
  exceedsLimit: boolean;
}

export async function splitPdfBySize(
  pdfBytes: Uint8Array,
  maxBytesPerPart: number,
  baseFilename: string,
  onProgress?: (currentPage: number, totalPages: number) => void
): Promise<{ zipBytes: Uint8Array; parts: SizePartResult[] }> {
  if (!Number.isFinite(maxBytesPerPart) || maxBytesPerPart < 50 * 1024) {
    throw new Error("Target size limit must be at least 50 KB.");
  }

  const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
  const total = srcDoc.getPageCount();
  const base = baseFilename.replace(/\.pdf$/i, "");
  const parts: SizePartResult[] = [];

  let currentIndices: number[] = [];
  let lastValidBytes: Uint8Array | null = null;

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total);
    const candidateIndices = [...currentIndices, i];
    const testDoc = await PDFDocument.create();
    const copied = await testDoc.copyPages(srcDoc, candidateIndices);
    copied.forEach((p) => testDoc.addPage(p));
    const testBytes = await testDoc.save({ useObjectStreams: true });

    if (testBytes.byteLength <= maxBytesPerPart || currentIndices.length === 0) {
      currentIndices = candidateIndices;
      lastValidBytes = testBytes;
      if (testBytes.byteLength > maxBytesPerPart && currentIndices.length === 1) {
        // Single page alone exceeds limit; flush it and warn in metadata
        parts.push({
          filename: `${base}-part-${String(parts.length + 1).padStart(2, "0")}.pdf`,
          pageRange: `${i + 1}`,
          bytes: testBytes,
          sizeBytes: testBytes.byteLength,
          exceedsLimit: true,
        });
        currentIndices = [];
        lastValidBytes = null;
      }
    } else {
      // Flush previous valid batch
      if (lastValidBytes && currentIndices.length > 0) {
        const start = currentIndices[0] + 1;
        const end = currentIndices[currentIndices.length - 1] + 1;
        parts.push({
          filename: `${base}-part-${String(parts.length + 1).padStart(2, "0")}.pdf`,
          pageRange: start === end ? `${start}` : `${start}-${end}`,
          bytes: lastValidBytes,
          sizeBytes: lastValidBytes.byteLength,
          exceedsLimit: false,
        });
      }
      // Start new batch with page i
      const singleDoc = await PDFDocument.create();
      const [singlePage] = await singleDoc.copyPages(srcDoc, [i]);
      singleDoc.addPage(singlePage);
      const singleBytes = await singleDoc.save({ useObjectStreams: true });
      if (singleBytes.byteLength > maxBytesPerPart) {
        parts.push({
          filename: `${base}-part-${String(parts.length + 1).padStart(2, "0")}.pdf`,
          pageRange: `${i + 1}`,
          bytes: singleBytes,
          sizeBytes: singleBytes.byteLength,
          exceedsLimit: true,
        });
        currentIndices = [];
        lastValidBytes = null;
      } else {
        currentIndices = [i];
        lastValidBytes = singleBytes;
      }
    }
  }

  if (lastValidBytes && currentIndices.length > 0) {
    const start = currentIndices[0] + 1;
    const end = currentIndices[currentIndices.length - 1] + 1;
    parts.push({
      filename: `${base}-part-${String(parts.length + 1).padStart(2, "0")}.pdf`,
      pageRange: start === end ? `${start}` : `${start}-${end}`,
      bytes: lastValidBytes,
      sizeBytes: lastValidBytes.byteLength,
      exceedsLimit: lastValidBytes.byteLength > maxBytesPerPart,
    });
  }

  const zip = new JSZip();
  for (const part of parts) {
    zip.file(part.filename, part.bytes);
  }
  const zipBytes = await zip.generateAsync({ type: "uint8array" });
  return { zipBytes, parts };
}
