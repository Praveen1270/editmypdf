import { PDFDocument } from "pdf-lib";
import { getPdfJs } from "./pdf-loader";

function binaryString(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return text;
}
const binaryBytes = (text: string) => Uint8Array.from(text, ch => ch.charCodeAt(0));

export interface RepairResult {
  bytes: Uint8Array;
  strategy: string;
  pagesRecovered: number;
}

/**
 * Attempts to recover a corrupted/truncated PDF using a cascade of strategies.
 * Stops at the first strategy that opens cleanly in pdf.js.
 */
export async function repairPdf(
  pdfBytes: Uint8Array,
  onProgress?: (msg: string) => void
): Promise<RepairResult> {
  // An encrypted source needs authorized decryption before any trailer reconstruction.
  let source: PDFDocument | undefined;
  try { source = await PDFDocument.load(pdfBytes, { ignoreEncryption: true, updateMetadata: false }); }
  catch { /* A damaged page tree may still be recoverable below. */ }
  if (source?.isEncrypted || (!source && /\/Encrypt\b/.test(binaryString(pdfBytes)))) {
    throw new Error("Unlock this PDF with its password before repairing it.");
  }
  // Strategy 1: lenient reload with pdf-lib and re-save
  try {
    onProgress?.("Trying lenient reload...");
    if (!source?.getPageCount()) throw new Error("No readable page tree.");
    const doc = source;
    const bytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
    if (await opensCleanly(bytes)) {
      return { bytes, strategy: "Lenient reload", pagesRecovered: doc.getPageCount() };
    }
  } catch (e) {
    /* fall through */
  }

  // Strategy 2: rebuild xref by scanning for objects
  try {
    onProgress?.("Rebuilding cross-reference table...");
    const bytes = rebuildXref(pdfBytes);
    if (bytes && (await opensCleanly(bytes))) {
      const doc = await PDFDocument.load(bytes);
      return { bytes, strategy: "Rebuilt cross-reference table", pagesRecovered: doc.getPageCount() };
    }
  } catch (e) {
    /* fall through */
  }

  // Strategy 3: truncated file - append missing endstream/endobj/trailer
  try {
    onProgress?.("Repairing truncated file...");
    const bytes = repairTruncated(pdfBytes);
    if (bytes && (await opensCleanly(bytes))) {
      const doc = await PDFDocument.load(bytes);
      return { bytes, strategy: "Truncated file repair", pagesRecovered: doc.getPageCount() };
    }
  } catch (e) {
    /* fall through */
  }

  // Strategy 4: rebuild page tree from loose /Type /Page objects
  try {
    onProgress?.("Rebuilding page tree...");
    const bytes = rebuildPageTree(pdfBytes);
    if (bytes && (await opensCleanly(bytes))) {
      const doc = await PDFDocument.load(bytes);
      return { bytes, strategy: "Rebuilt page tree", pagesRecovered: doc.getPageCount() };
    }
  } catch (e) {
    /* fall through */
  }

  // Strategy 5: salvage - render whatever pages pdf.js can draw into images
  try {
    onProgress?.("Salvaging recoverable pages...");
    const { bytes, count } = await salvagePages(pdfBytes);
    if (bytes && count > 0) {
      return { bytes, strategy: "Salvage (rendered pages to images)", pagesRecovered: count };
    }
  } catch (e) {
    /* fall through */
  }

  throw new Error("Could not repair this PDF. The file may be too damaged to recover.");
}

async function opensCleanly(bytes: Uint8Array): Promise<boolean> {
  try {
    const pdfjs = await getPdfJs();
    const task = pdfjs.getDocument({ data: bytes.slice() });
    const doc = await task.promise;
    try {
      if (!doc.numPages) return false;
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p);
        await page.getOperatorList();
        page.cleanup();
      }
      return true;
    } finally { await doc.destroy(); }
  } catch {
    return false;
  }
}

function rebuildXref(input: Uint8Array): Uint8Array | null {
  const text = binaryString(input);
  // Find all objects
  const objRegex = /(\d+)\s+(\d+)\s+obj\b/g;
  const offsets: { num: number; gen: number; off: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = objRegex.exec(text)) !== null) {
    offsets.push({ num: parseInt(m[1]), gen: parseInt(m[2]), off: m.index });
  }
  if (offsets.length === 0) return null;

  // Find trailer root
  let rootMatch = text.match(/\/Root\s+(\d+)\s+(\d+)\s+R/);
  let root = rootMatch ? `${rootMatch[1]} ${rootMatch[2]} R` : null;

  // If no root, try to find catalog
  if (!root) {
    for (const o of offsets) {
      const slice = text.slice(o.off, o.off + 200);
      if (slice.includes("/Type") && slice.includes("/Catalog")) {
        root = `${o.num} ${o.gen} R`;
        break;
      }
    }
  }
  if (!root) return null;

  // Write only occupied xref subsections. Sparse object numbers need no filler allocation.
  const entries = new Map(offsets.map(object => [object.num, object]));
  const sorted = Array.from(entries.values()).filter(object => object.num > 0).sort((a, b) => a.num - b.num);
  if (!sorted.length || sorted.some(o => !Number.isSafeInteger(o.num) || o.num > 2147483647 || o.gen > 65535)) return null;
  const maxObj = sorted[sorted.length - 1].num;
  const xrefOffset = text.length + 1;
  let xref = "xref\n0 1\n0000000000 65535 f \n";
  for (let i = 0; i < sorted.length;) {
    let end = i + 1;
    while (end < sorted.length && sorted[end].num === sorted[end - 1].num + 1) end++;
    xref += sorted[i].num + " " + (end - i) + "\n";
    for (; i < end; i++) {
      const object = sorted[i];
      xref += String(object.off).padStart(10, "0") + " " + String(object.gen).padStart(5, "0") + " n \n";
    }
  }
  const trailer = `trailer\n<< /Size ${maxObj + 1} /Root ${root} >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  const out = text + "\n" + xref + trailer;
  return binaryBytes(out);
}

function repairTruncated(input: Uint8Array): Uint8Array | null {
  const text = binaryString(input);
  let fixed = text;
  // Ensure last object closed
  if (!fixed.includes("%%EOF")) {
    // close any open stream
    if (!fixed.trimEnd().endsWith("endobj") && !fixed.trimEnd().endsWith("endstream")) {
      fixed = fixed.trimEnd() + "\nendstream\nendobj\n";
    }
    // find root
    const rootMatch = fixed.match(/\/Root\s+(\d+)\s+(\d+)\s+R/);
    const root = rootMatch ? `${rootMatch[1]} ${rootMatch[2]} R` : null;
    if (!root) return null;
    // find max object
    const objRegex = /(\d+)\s+(\d+)\s+obj\b/g;
    let maxObj = 0;
    let m: RegExpExecArray | null;
    while ((m = objRegex.exec(fixed)) !== null) {
      maxObj = Math.max(maxObj, parseInt(m[1]));
    }
    const xrefOffset = fixed.length;
    let xref = "xref\n0 " + (maxObj + 1) + "\n";
    xref += "0000000000 65535 f \n";
    // approximate offsets: not accurate but try
    const trailer = `trailer\n<< /Size ${maxObj + 1} /Root ${root} >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    fixed = fixed.trimEnd() + "\n" + xref + trailer;
  }
  return binaryBytes(fixed);
}

function rebuildPageTree(input: Uint8Array): Uint8Array | null {
  const text = binaryString(input);
  // Collect /Type /Page objects
  const pageObjNums: number[] = [];
  const objRegex = /(\d+)\s+(\d+)\s+obj\b/g;
  let m: RegExpExecArray | null;
  while ((m = objRegex.exec(text)) !== null) {
    const start = m.index;
    const slice = text.slice(start, start + 300);
    if (slice.includes("/Type") && /\/Type\s*\/Page[^s]/.test(slice)) {
      pageObjNums.push(parseInt(m[1]));
    }
  }
  if (pageObjNums.length === 0) return null;

  // Find an existing /Pages or create one by reusing last object number +1
  const maxObj = Math.max(...Array.from(text.matchAll(/(\d+)\s+\d+\s+obj/g)).map((x) => parseInt(x[1])));
  const pagesObjNum = maxObj + 1;
  const catalogMatch = text.match(/(\d+)\s+(\d+)\s+obj[^]*?\/Type\s*\/Catalog/);
  let catalogNum = catalogMatch ? parseInt(catalogMatch[1]) : null;

  // Build a new /Pages object referencing all pages
  const kids = pageObjNums.map((n) => `${n} 0 R`).join(" ");
  const pagesObj = `${pagesObjNum} 0 obj\n<< /Type /Pages /Kids [ ${kids} ] /Count ${pageObjNums.length} >>\nendobj\n`;

  // Patch catalog to point to new Pages
  let fixed = text;
  if (catalogNum) {
    fixed = fixed.replace(
      new RegExp(`(${catalogNum}\\s+0\\s+obj[^]*?)/Type\\s*/Catalog`),
      `$1/Type /Catalog`
    );
    // ensure /Pages reference
    if (!new RegExp(`${catalogNum}\\s+0\\s+obj[^]*?/Pages`).test(fixed)) {
      fixed = fixed.replace(
        new RegExp(`(${catalogNum}\\s+0\\s+obj)`),
        `$1\n<< /Type /Catalog /Pages ${pagesObjNum} 0 R >>`
      );
    }
  }

  fixed = fixed.trimEnd() + "\n" + pagesObj + "\n%%EOF\n";
  return binaryBytes(fixed);
}

async function salvagePages(input: Uint8Array): Promise<{ bytes: Uint8Array; count: number }> {
  const pdfjs = await getPdfJs();
  let srcDoc: any;
  try {
    const task = pdfjs.getDocument({ data: input.slice() });
    srcDoc = await task.promise;
  } catch {
    // try with disableAutoFetch
    const task = pdfjs.getDocument({ data: input.slice(), disableAutoFetch: true });
    srcDoc = await task.promise;
  }
  const totalPages = srcDoc.numPages;
  const outDoc = await PDFDocument.create();
  let count = 0;
  const canvas = document.createElement("canvas");
  for (let i = 1; i <= totalPages; i++) {
    try {
      const page = await srcDoc.getPage(i);
      const viewport = page.getViewport({ scale: 2 });
      if (viewport.width * viewport.height > 16_000_000 || Math.max(viewport.width, viewport.height) > 16384) continue;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      await page.render({ canvasContext: ctx as any, viewport }).promise;
      const blob = await new Promise<Blob>((res, rej) =>
        canvas.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/jpeg", 0.9)
      );
      const buf = await blob.arrayBuffer();
      const img = await outDoc.embedJpg(new Uint8Array(buf));
      const unscaled = page.getViewport({ scale: 1 });
      const outPage = outDoc.addPage([unscaled.width, unscaled.height]);
      outPage.drawImage(img, { x: 0, y: 0, width: unscaled.width, height: unscaled.height });
      count++;
    } catch {
      /* Continue salvaging other pages. */
    } finally { canvas.width = canvas.height = 0; }
  }
  await srcDoc.destroy();
  if (count === 0) throw new Error("No pages recoverable");
  const bytes = await outDoc.save({ useObjectStreams: true });
  return { bytes, count };
}