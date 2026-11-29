import JSZip from "jszip";
import { getPdfJs } from "./pdf-loader";

export interface ExtractedPdfImage {
  id: string;
  pageNumber: number;
  width: number;
  height: number;
  filename: string;
  dataUrl: string;
  pngBytes: Uint8Array;
}

async function imageObjectToPng(imgObj: any): Promise<{ dataUrl: string; pngBytes: Uint8Array; width: number; height: number } | null> {
  if (!imgObj) return null;
  const width = imgObj.width || imgObj.naturalWidth || 0;
  const height = imgObj.height || imgObj.naturalHeight || 0;
  if (width <= 0 || height <= 0) return null;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  if (imgObj.bitmap && typeof ImageBitmap !== "undefined" && imgObj.bitmap instanceof ImageBitmap) {
    ctx.drawImage(imgObj.bitmap, 0, 0);
  } else if (imgObj instanceof HTMLImageElement || imgObj instanceof HTMLCanvasElement) {
    ctx.drawImage(imgObj, 0, 0);
  } else if (imgObj.data) {
    const raw = imgObj.data as Uint8ClampedArray | Uint8Array;
    const rgba = new Uint8ClampedArray(width * height * 4);
    const kind = imgObj.kind;
    // PDF.js ImageKind: 1 = GRAYSCALE_1BPP, 2 = RGB_24BPP, 3 = RGBA_32BPP
    if (kind === 1 || raw.length === Math.ceil((width * height) / 8)) {
      const rowBytes = Math.ceil(width / 8);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const bit = (raw[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1;
          const v = bit ? 255 : 0;
          const o = (y * width + x) * 4;
          rgba[o] = rgba[o + 1] = rgba[o + 2] = v;
          rgba[o + 3] = 255;
        }
      }
    } else if (raw.length === width * height * 3 || kind === 2) {
      for (let i = 0, o = 0; i < width * height; i++, o += 4) {
        const s = i * 3;
        rgba[o] = raw[s];
        rgba[o + 1] = raw[s + 1];
        rgba[o + 2] = raw[s + 2];
        rgba[o + 3] = 255;
      }
    } else if (raw.length === width * height * 4) {
      rgba.set(raw);
    } else if (raw.length === width * height) {
      for (let i = 0, o = 0; i < width * height; i++, o += 4) {
        rgba[o] = rgba[o + 1] = rgba[o + 2] = raw[i];
        rgba[o + 3] = 255;
      }
    } else {
      return null;
    }
    ctx.putImageData(new ImageData(rgba, width, height), 0, 0);
  } else {
    return null;
  }

  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
  if (!blob) return null;
  const pngBytes = new Uint8Array(await blob.arrayBuffer());
  const dataUrl = canvas.toDataURL("image/png");
  return { dataUrl, pngBytes, width, height };
}

export async function extractEmbeddedPdfImages(
  pdfBytes: Uint8Array,
  onProgress?: (current: number, total: number) => void
): Promise<ExtractedPdfImage[]> {
  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await task.promise;
  const totalPages = doc.numPages;
  const OPS = pdfjs.OPS;

  const images: ExtractedPdfImage[] = [];
  const seenKeys = new Set<string>();
  let imgCounter = 0;

  try {
    for (let p = 1; p <= totalPages; p++) {
      onProgress?.(p, totalPages);
      const page = await doc.getPage(p);
      // Trigger resource resolution with viewport
      const opList = await page.getOperatorList();

      for (let i = 0; i < opList.fnArray.length; i++) {
        const fn = opList.fnArray[i];
        const args = opList.argsArray[i];

        if (fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat) {
          const objName = args?.[0];
          if (!objName || seenKeys.has(`${p}:${objName}`)) continue;
          seenKeys.add(`${p}:${objName}`);

          try {
            const imgObj = await new Promise<any>((resolve) => {
              const timeout = setTimeout(() => resolve(null), 1500);
              try {
                if (page.objs.has(objName)) {
                  clearTimeout(timeout);
                  resolve(page.objs.get(objName));
                } else {
                  page.objs.get(objName, (data: any) => {
                    clearTimeout(timeout);
                    resolve(data);
                  });
                }
              } catch {
                clearTimeout(timeout);
                resolve(null);
              }
            });
            const converted = await imageObjectToPng(imgObj);
            if (converted) {
              imgCounter++;
              images.push({
                id: `img-${p}-${imgCounter}`,
                pageNumber: p,
                width: converted.width,
                height: converted.height,
                filename: `page-${p}-image-${imgCounter}.png`,
                dataUrl: converted.dataUrl,
                pngBytes: converted.pngBytes,
              });
            }
          } catch {
            /* skip unreadable image object */
          }
        } else if (fn === OPS.paintInlineImageXObject && args?.[0]) {
          const converted = await imageObjectToPng(args[0]);
          if (converted) {
            imgCounter++;
            images.push({
              id: `img-${p}-${imgCounter}`,
              pageNumber: p,
              width: converted.width,
              height: converted.height,
              filename: `page-${p}-inline-${imgCounter}.png`,
              dataUrl: converted.dataUrl,
              pngBytes: converted.pngBytes,
            });
          }
        }
      }
    }
  } finally {
    await doc.destroy();
  }

  return images;
}

export async function packageImagesZip(images: ExtractedPdfImage[]): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const img of images) {
    zip.file(img.filename, img.pngBytes);
  }
  return await zip.generateAsync({ type: "uint8array" });
}
