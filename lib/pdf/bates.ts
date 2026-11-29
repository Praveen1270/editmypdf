import JSZip from "jszip";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { inVisiblePage } from "./page-geometry";

export type BatesPosition =
  | "bottom-right"
  | "bottom-center"
  | "bottom-left"
  | "top-right"
  | "top-center"
  | "top-left";

export interface BatesOptions {
  prefix: string;
  suffix: string;
  startNumber: number;
  digits: number;
  position: BatesPosition;
  fontSize?: number;
  marginPt?: number;
  colorHex?: string;
}

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  const n = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
  if (isNaN(n)) return rgb(0.1, 0.1, 0.1);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

export function formatBatesLabel(num: number, opts: Pick<BatesOptions, "prefix" | "suffix" | "digits">): string {
  const padded = String(Math.max(0, num)).padStart(Math.max(1, opts.digits), "0");
  return `${opts.prefix}${padded}${opts.suffix}`;
}

export async function applyBatesNumbering(
  inputs: { name: string; bytes: Uint8Array }[],
  options: BatesOptions
): Promise<{
  type: "pdf" | "zip";
  bytes: Uint8Array;
  filename: string;
  lastNumber: number;
  totalPages: number;
}> {
  if (inputs.length === 0) throw new Error("Upload at least one PDF.");
  if (!Number.isSafeInteger(options.startNumber) || options.startNumber < 0 || !Number.isInteger(options.digits) || options.digits < 1 || options.digits > 20) throw new Error("Use a non-negative starting number and 1–20 numbering digits.");

  const fontSize = options.fontSize ?? 10;
  const margin = options.marginPt ?? 28;
  const color = hexToRgb(options.colorHex || "#111827");

  let counter = options.startNumber;
  let totalPages = 0;

  const stampSingle = async (bytes: Uint8Array): Promise<Uint8Array> => {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    for (const page of doc.getPages()) {
      inVisiblePage(page, ({ width, height }) => {
      const label = formatBatesLabel(counter++, options);
      totalPages++;
      const textW = font.widthOfTextAtSize(label, fontSize);

      let x = margin;
      if (options.position.endsWith("center")) x = (width - textW) / 2;
      else if (options.position.endsWith("right")) x = width - margin - textW;

      const y = options.position.startsWith("top") ? height - margin - fontSize : margin;
      page.drawText(label, { x, y, size: fontSize, font, color });
      });
    }
    return await doc.save({ useObjectStreams: true });
  };

  if (inputs.length === 1) {
    const out = await stampSingle(inputs[0].bytes);
    return {
      type: "pdf",
      bytes: out,
      filename: inputs[0].name.replace(/\.pdf$/i, "") + "-bates.pdf",
      lastNumber: counter - 1,
      totalPages,
    };
  }

  const zip = new JSZip();
  for (let i = 0; i < inputs.length; i++) {
    const stamped = await stampSingle(inputs[i].bytes);
    const outName = inputs[i].name.replace(/\.pdf$/i, "") + "-bates.pdf";
    zip.file(`${String(i + 1).padStart(2, "0")}-${outName}`, stamped);
  }
  const zipBytes = await zip.generateAsync({ type: "uint8array" });
  return {
    type: "zip",
    bytes: zipBytes,
    filename: "bates-numbered-production.zip",
    lastNumber: counter - 1,
    totalPages,
  };
}
