import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function powerpointToPdf(pptxBytes: Uint8Array): Promise<Uint8Array> {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(pptxBytes);

  // 1. Detect presentation slide dimensions from ppt/presentation.xml
  let pageW = 960;
  let pageH = 540; // Default widescreen 16:9 in PDF points

  const presXml = await zip.file("ppt/presentation.xml")?.async("string");
  try {
    if (presXml) {
      const sizeTag = presXml.match(/<p:sldSz\b[^>]*>/i)?.[0];
      const cx = sizeTag?.match(/\bcx\s*=\s*["'](\d+)["']/i)?.[1];
      const cy = sizeTag?.match(/\bcy\s*=\s*["'](\d+)["']/i)?.[1];
      const match = cx && cy ? ["", cx, cy] : null;
      if (match) {
        const cxEmu = parseInt(match[1], 10);
        const cyEmu = parseInt(match[2], 10);
        if (cxEmu > 0 && cyEmu > 0) {
          // 914400 EMUs = 72 points (1 inch) => 1 pt = 12700 EMUs
          pageW = Math.round(cxEmu / 12700);
          pageH = Math.round(cyEmu / 12700);
        }
      }
    }
  } catch {
    /* fallback to 960x540 */
  }

  // 2. Locate all slide XML files in order
  let slideFiles = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)/i)![1], 10);
      const nb = parseInt(b.match(/slide(\d+)/i)![1], 10);
      return na - nb;
    });

  // Presentation relationships define reading order; filenames retain creation order
  // after slides are moved or removed in PowerPoint.
  if (presXml) {
    const relsXml = await zip.file("ppt/_rels/presentation.xml.rels")?.async("string");
    if (!relsXml) throw new Error("Invalid PowerPoint: missing presentation relationships.");
    const attributes = (tag: string) => Object.fromEntries(Array.from(tag.matchAll(/([\w:.-]+)\s*=\s*(["'])(.*?)\2/g), m => [m[1], m[3]]));
    const relations = new Map<string, string>();
    for (const match of relsXml.matchAll(/<Relationship\b[^>]*>/g)) {
      const attrs = attributes(match[0]);
      if (attrs.Type?.endsWith("/slide") && attrs.TargetMode !== "External") {
        const parts: string[] = attrs.Target?.startsWith("/") ? [] : ["ppt"];
        for (const part of (attrs.Target || "").split("/")) {
          if (part === "..") parts.pop();
          else if (part && part !== ".") parts.push(part);
        }
        relations.set(attrs.Id, parts.join("/"));
      }
    }
    slideFiles = Array.from(presXml.matchAll(/<p:sldId\b[^>]*>/g), match => {
      const id = attributes(match[0])["r:id"];
      const path = relations.get(id);
      if (!path || !zip.file(path)) throw new Error("Invalid PowerPoint: a presentation slide is missing.");
      return path;
    });
  }

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);

  if (slideFiles.length === 0) {
    const page = doc.addPage([pageW, pageH]);
    page.drawText("No slides found in PowerPoint presentation.", {
      x: 40,
      y: pageH - 50,
      size: 14,
      font,
      color: rgb(0.2, 0.2, 0.2),
    });
    return doc.save();
  }

  for (let sIdx = 0; sIdx < slideFiles.length; sIdx++) {
    const sf = slideFiles[sIdx];
    const xml = (await zip.file(sf)?.async("string")) || "";

    // Extract text chunks from <a:t>
    const texts: string[] = [];
    const regex = /<a:t[^>]*>([\s\S]*?)<\/a:t>/g;
    let m;
    while ((m = regex.exec(xml)) !== null) {
      const t = m[1]
        .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code: string) => {
          const value = code[0].toLowerCase() === "x" ? parseInt(code.slice(1), 16) : parseInt(code, 10);
          return value <= 0x10ffff ? String.fromCodePoint(value) : "?";
        })
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, "&")
        .trim();
      if (t) texts.push(t);
    }

    // Try embedding slide background/embedded images from ppt/slides/_rels/
    const relsFile = sf.replace("ppt/slides/slide", "ppt/slides/_rels/slide") + ".rels";
    const slideImages: Uint8Array[] = [];
    try {
      const relsXml = await zip.file(relsFile)?.async("string");
      if (relsXml) {
        const imgRegex = /Target="(\.\.\/media\/[^"]+)"/g;
        let im;
        while ((im = imgRegex.exec(relsXml)) !== null) {
          const mediaPath = "ppt/" + im[1].replace(/^\.\.\//, "");
          const imgData = await zip.file(mediaPath)?.async("uint8array");
          if (imgData) slideImages.push(imgData);
        }
      }
    } catch {
      /* ignore media rels */
    }

    let page = doc.addPage([pageW, pageH]);
    let y = pageH - 45;

    // Slide Header
    page.drawText(`Slide ${sIdx + 1}`, {
      x: 40,
      y,
      size: 16,
      font: boldFont,
      color: rgb(0.15, 0.15, 0.2),
    });
    y -= 35;

    // Draw embedded images if any (thumbnails on side or top)
    if (slideImages.length > 0) {
      try {
        const firstImg = slideImages[0];
        let embeddedImg = null;
        try {
          embeddedImg = await doc.embedPng(firstImg);
        } catch {
          try {
            embeddedImg = await doc.embedJpg(firstImg);
          } catch {
            /* ignore unsupported image format */
          }
        }
        if (embeddedImg) {
          const maxImgW = Math.min(220, pageW * 0.28);
          const maxImgH = Math.min(180, pageH * 0.35);
          const scale = Math.min(maxImgW / embeddedImg.width, maxImgH / embeddedImg.height);
          const iw = embeddedImg.width * scale;
          const ih = embeddedImg.height * scale;
          page.drawImage(embeddedImg, {
            x: pageW - iw - 40,
            y: pageH - ih - 45,
            width: iw,
            height: ih,
          });
        }
      } catch {
        /* best effort */
      }
    }

    // Draw text with word-wrapping and multi-page overflow handling
    const maxTextW = slideImages.length > 0 ? pageW - 300 : pageW - 80;
    const fontSize = 12;
    const lineHeight = 18;

    for (const t of texts) {
      // Clean non-latin-1 for standard font
      const clean = t.replace(/[^\x20-\x7E]/g, "?");
      // Word wrap
      const words = clean.split(" ");
      let line = "";

      for (const w of words) {
        const testLine = line ? `${line} ${w}` : w;
        const testW = font.widthOfTextAtSize(testLine, fontSize);
        if (testW <= maxTextW) {
          line = testLine;
        } else {
          if (y < 45) {
            // Continuation page when slide text overflows
            page = doc.addPage([pageW, pageH]);
            y = pageH - 45;
            page.drawText(`Slide ${sIdx + 1} (continued)`, {
              x: 40,
              y,
              size: 13,
              font: boldFont,
              color: rgb(0.4, 0.4, 0.4),
            });
            y -= 30;
          }
          page.drawText(line, { x: 40, y, size: fontSize, font, color: rgb(0.1, 0.1, 0.1) });
          y -= lineHeight;
          line = w;
        }
      }

      if (line) {
        if (y < 45) {
          page = doc.addPage([pageW, pageH]);
          y = pageH - 45;
          page.drawText(`Slide ${sIdx + 1} (continued)`, {
            x: 40,
            y,
            size: 13,
            font: boldFont,
            color: rgb(0.4, 0.4, 0.4),
          });
          y -= 30;
        }
        page.drawText(line, { x: 40, y, size: fontSize, font, color: rgb(0.1, 0.1, 0.1) });
        y -= lineHeight + 4;
      }
    }
  }

  return doc.save();
}
