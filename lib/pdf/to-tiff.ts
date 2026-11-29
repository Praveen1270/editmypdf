import { getPdfJs } from "./pdf-loader";

export type TiffColorMode = "rgb" | "grayscale" | "bw";
export type TiffCompression = "none" | "packbits";

export interface PdfToTiffOptions {
  dpi?: number;
  colorMode?: TiffColorMode;
  compression?: TiffCompression;
  signal?: AbortSignal;
  onProgress?: (current: number, total: number) => void;
}

export interface TiffPageData {
  width: number;
  height: number;
  samplesPerPixel: number;
  bitsPerSample: number[];
  photometric: number; // 1 = BlackIsZero, 2 = RGB
  pixels: Uint8Array;
}

/**
 * Pure TypeScript Baseline Multi-Page TIFF encoder (little-endian).
 */
export function encodeMultiPageTiff(pages: TiffPageData[], dpi: number, compression: TiffCompression = "none"): Uint8Array {
  validateDpi(dpi);
  if (!pages.length) throw new Error("At least one TIFF page is required.");
  if (!["none", "packbits"].includes(compression)) throw new Error("Unsupported TIFF compression.");
  const payloads = pages.map(p => {
    if (![p.width, p.height].every(n => Number.isInteger(n) && n > 0) || ![1, 3].includes(p.samplesPerPixel) || p.bitsPerSample.length !== p.samplesPerPixel || p.bitsPerSample.some(n => n !== 1 && n !== 8)) throw new Error("Invalid TIFF page dimensions or pixel format.");
    const rowBytes = Math.ceil(p.width * p.bitsPerSample.reduce((sum, n) => sum + n, 0) / 8);
    if (p.pixels.length !== rowBytes * p.height) throw new Error("TIFF pixel buffer does not match its page dimensions.");
    return compression === "packbits" ? encodePackBits(p.pixels, rowBytes) : p.pixels;
  });
  // Compute total file size
  let offset = 8; // 8-byte TIFF header (II, 42, firstIFDOffset)
  const pageLayouts = pages.map((p, index) => {
    const entryCount = 12;
    const ifdSize = 2 + entryCount * 12 + 4;
    const extraBpsSize = p.bitsPerSample.length > 1 ? p.bitsPerSample.length * 2 : 0;
    const resSize = 16; // XResolution (8B) + YResolution (8B)
    const ifdOffset = offset;
    const extraOffset = ifdOffset + ifdSize;
    const stripOffset = extraOffset + extraBpsSize + resSize;
    offset = stripOffset + payloads[index].byteLength;
    // TIFF directories and out-of-line values must begin on word boundaries.
    offset += offset % 2;
    if (offset > 0xffffffff) throw new Error("Output exceeds the classic TIFF 4 GB limit.");
    return { ifdOffset, extraOffset, stripOffset, entryCount };
  });

  const out = new Uint8Array(offset);
  const view = new DataView(out.buffer);

  // TIFF Header: little endian "II", magic 42, first IFD offset
  out[0] = 0x49;
  out[1] = 0x49;
  view.setUint16(2, 42, true);
  view.setUint32(4, pageLayouts[0].ifdOffset, true);

  pages.forEach((p, idx) => {
    const layout = pageLayouts[idx];
    let pos = layout.ifdOffset;
    view.setUint16(pos, layout.entryCount, true);
    pos += 2;

    const writeTag = (tag: number, type: number, count: number, value: number) => {
      view.setUint16(pos, tag, true);
      view.setUint16(pos + 2, type, true);
      view.setUint32(pos + 4, count, true);
      if (type === 3 && count === 1) {
        view.setUint16(pos + 8, value, true);
        view.setUint16(pos + 10, 0, true);
      } else {
        view.setUint32(pos + 8, value, true);
      }
      pos += 12;
    };

    const bpsOffset = layout.extraOffset;
    const resOffset = layout.extraOffset + (p.bitsPerSample.length > 1 ? p.bitsPerSample.length * 2 : 0);

    // 256 ImageWidth (LONG)
    writeTag(256, 4, 1, p.width);
    // 257 ImageLength (LONG)
    writeTag(257, 4, 1, p.height);
    // 258 BitsPerSample (SHORT)
    if (p.bitsPerSample.length === 1) {
      writeTag(258, 3, 1, p.bitsPerSample[0]);
    } else {
      writeTag(258, 3, p.bitsPerSample.length, bpsOffset);
      p.bitsPerSample.forEach((b, bi) => view.setUint16(bpsOffset + bi * 2, b, true));
    }
    // 259 Compression = 1 (Uncompressed)
    writeTag(259, 3, 1, compression === "packbits" ? 32773 : 1);
    // 262 PhotometricInterpretation
    writeTag(262, 3, 1, p.photometric);
    // 273 StripOffsets
    writeTag(273, 4, 1, layout.stripOffset);
    // 277 SamplesPerPixel
    writeTag(277, 3, 1, p.samplesPerPixel);
    // 278 RowsPerStrip
    writeTag(278, 4, 1, p.height);
    // 279 StripByteCounts
    writeTag(279, 4, 1, payloads[idx].byteLength);
    // 282 XResolution (RATIONAL)
    writeTag(282, 5, 1, resOffset);
    // 283 YResolution (RATIONAL)
    writeTag(283, 5, 1, resOffset + 8);
    // ResolutionUnit = inch; stored resolution values represent DPI.
    writeTag(296, 3, 1, 2);

    // Next IFD offset (0 if last page)
    const nextIfd = idx + 1 < pageLayouts.length ? pageLayouts[idx + 1].ifdOffset : 0;
    view.setUint32(pos, nextIfd, true);

    // Write resolution rationals (dpi / 1)
    view.setUint32(resOffset, dpi, true);
    view.setUint32(resOffset + 4, 1, true);
    view.setUint32(resOffset + 8, dpi, true);
    view.setUint32(resOffset + 12, 1, true);

    // Write pixel buffer
    out.set(payloads[idx], layout.stripOffset);
  });

  return out;
}

/** TIFF PackBits packets must stop at scanline boundaries. */
function encodePackBits(pixels: Uint8Array, rowBytes: number): Uint8Array {
  const out = new Uint8Array(pixels.length + pixels.length / rowBytes * (Math.ceil(rowBytes / 128) + 2));
  let written = 0;
  for (let row = 0; row < pixels.length; row += rowBytes) {
    const end = row + rowBytes;
    let i = row;
    while (i < end) {
      let run = 1;
      while (i + run < end && run < 128 && pixels[i + run] === pixels[i]) run++;
      if (run >= 3) { out[written++] = 257 - run; out[written++] = pixels[i]; i += run; continue; }
      const start = i; i += run;
      while (i < end && i - start < 128) {
        run = 1;
        while (i + run < end && run < 128 && pixels[i + run] === pixels[i]) run++;
        if (run >= 3) break;
        i += Math.min(run, 128 - (i - start));
      }
      out[written++] = i - start - 1; for (let j = start; j < i; j++) out[written++] = pixels[j];
    }
  }
  return out.slice(0, written);
}

function validateDpi(dpi: number): void {
  if (!Number.isInteger(dpi) || dpi < 1 || dpi > 1200) {
    throw new Error("TIFF resolution must be a whole number between 1 and 1200 DPI.");
  }
}

export async function pdfToTiff(
  pdfBytes: Uint8Array,
  options: PdfToTiffOptions = {}
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { dpi = 150, colorMode = "rgb", compression = "none", onProgress, signal } = options;
  validateDpi(dpi);
  if (!["rgb", "grayscale", "bw"].includes(colorMode)) throw new Error("Unsupported TIFF color mode.");
  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await task.promise;
  const totalPages = doc.numPages;
  const scale = dpi / 72;

  const pages: TiffPageData[] = [];
  try {
    for (let p = 1; p <= totalPages; p++) {
      signal?.throwIfAborted();
      onProgress?.(p, totalPages);
      const page = await doc.getPage(p);
      const viewport = page.getViewport({ scale });
      const w = Math.max(1, Math.floor(viewport.width));
      const h = Math.max(1, Math.floor(viewport.height));
      if (w * h > 64_000_000) throw new Error("This page is too large at the selected DPI. Choose a lower resolution.");

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas context unavailable");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      await page.render({ canvasContext: ctx as any, viewport }).promise;
      signal?.throwIfAborted();

      const rgba = ctx.getImageData(0, 0, w, h).data;

      if (colorMode === "rgb") {
        const rgb = new Uint8Array(w * h * 3);
        for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
          rgb[j] = rgba[i];
          rgb[j + 1] = rgba[i + 1];
          rgb[j + 2] = rgba[i + 2];
        }
        pages.push({
          width: w,
          height: h,
          samplesPerPixel: 3,
          bitsPerSample: [8, 8, 8],
          photometric: 2,
          pixels: rgb,
        });
      } else if (colorMode === "grayscale") {
        const gray = new Uint8Array(w * h);
        for (let i = 0, j = 0; i < rgba.length; i += 4, j++) {
          gray[j] = (rgba[i] * 77 + rgba[i + 1] * 150 + rgba[i + 2] * 29) >> 8;
        }
        pages.push({
          width: w,
          height: h,
          samplesPerPixel: 1,
          bitsPerSample: [8],
          photometric: 1,
          pixels: gray,
        });
      } else {
        // 1-bit B&W packed MSB-first per row
        const rowBytes = Math.ceil(w / 8);
        const bw = new Uint8Array(rowBytes * h);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const lum = (rgba[idx] * 77 + rgba[idx + 1] * 150 + rgba[idx + 2] * 29) >> 8;
            if (lum > 140) {
              bw[y * rowBytes + (x >> 3)] |= 1 << (7 - (x & 7));
            }
          }
        }
        pages.push({
          width: w,
          height: h,
          samplesPerPixel: 1,
          bitsPerSample: [1],
          photometric: 1,
          pixels: bw,
        });
      }
      canvas.width = 0; canvas.height = 0; page.cleanup();
    }
  } finally {
    await doc.destroy();
  }

  return { bytes: encodeMultiPageTiff(pages, dpi, compression), pageCount: totalPages };
}
