import JSZip from "jszip";
import { mergePDFs } from "./merge";
import { compressPDF } from "./compress";
import { splitPdfBySize, SizePartResult } from "./split-advanced";

export type GstPresetId = "scn-reply" | "appeal" | "custom";

export interface GstPrepOptions {
  preset: GstPresetId;
  maxMbPerPart: number;
  maxParts: number;
  compressFirst?: boolean;
  onProgress?: (msg: string) => void;
}

export interface GstPrepResult {
  zipBytes: Uint8Array;
  parts: SizePartResult[];
  originalBytes: number;
  compressedBytes: number;
  exceedsMaxParts: boolean;
}

export async function prepareGstFilingPdfs(
  inputs: { name: string; bytes: Uint8Array }[],
  options: GstPrepOptions
): Promise<GstPrepResult> {
  if (inputs.length === 0) {
    throw new Error("Add at least one PDF document.");
  }

  const { maxMbPerPart, maxParts, compressFirst = true, onProgress } = options;
  const maxBytesPerPart = Math.max(0.5, maxMbPerPart) * 1024 * 1024;
  const originalBytes = inputs.reduce((s, f) => s + f.bytes.byteLength, 0);

  let workingBytes: Uint8Array;
  const baseName =
    inputs.length === 1
      ? inputs[0].name.replace(/\.pdf$/i, "")
      : "gst-compiled-filing";

  if (inputs.length > 1) {
    onProgress?.(`Merging ${inputs.length} PDF documents…`);
    workingBytes = await mergePDFs(inputs.map((f) => ({ name: f.name, bytes: f.bytes })));
  } else {
    workingBytes = inputs[0].bytes;
  }

  let compressedBytes = workingBytes.byteLength;
  if (compressFirst && workingBytes.byteLength > maxBytesPerPart * 0.85) {
    onProgress?.("Optimizing PDF size for GST portal limits…");
    try {
      const res = await compressPDF(workingBytes, "recommended");
      if (res.bytes.byteLength < workingBytes.byteLength) {
        workingBytes = res.bytes;
        compressedBytes = res.bytes.byteLength;
      }
    } catch {
      /* fallback to original bytes if raster compression fails */
    }
  }

  onProgress?.(`Splitting into parts under ${maxMbPerPart} MB…`);
  const splitRes = await splitPdfBySize(workingBytes, maxBytesPerPart, baseName);

  // Repackage with clean GST filing numbering
  const zip = new JSZip();
  const renamedParts = splitRes.parts.map((p, idx) => {
    const cleanName = `${baseName}-part-${idx + 1}-of-${splitRes.parts.length}.pdf`;
    zip.file(cleanName, p.bytes);
    return { ...p, filename: cleanName };
  });

  const zipBytes = await zip.generateAsync({ type: "uint8array" });

  return {
    zipBytes,
    parts: renamedParts,
    originalBytes,
    compressedBytes,
    exceedsMaxParts: renamedParts.length > maxParts,
  };
}
