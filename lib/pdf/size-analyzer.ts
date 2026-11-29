import {
  PDFDocument,
  PDFDict,
  PDFName,
  PDFRawStream,
  PDFRef,
} from "pdf-lib";

export interface SizeCategoryBreakdown {
  id: string;
  label: string;
  bytes: number;
  percent: number;
  count: number;
  note: string;
}

export interface LargeObjectInfo {
  objectNumber: number;
  type: string;
  subtype?: string;
  bytes: number;
  detail: string;
}

export interface PdfSizeAnalysis {
  totalBytes: number;
  pageCount: number;
  revisionCount: number;
  categories: SizeCategoryBreakdown[];
  largestObjects: LargeObjectInfo[];
  recommendations: string[];
}

/**
 * Inspects PDF indirect objects and streams locally to explain what takes up space.
 */
export async function analyzePdfSize(pdfBytes: Uint8Array): Promise<PdfSizeAnalysis> {
  const totalBytes = pdfBytes.byteLength;
  const rawText = new TextDecoder("latin1").decode(pdfBytes);
  const eofMatches = rawText.match(/%%EOF/g);
  const revisionCount = eofMatches ? eofMatches.length : 1;

  const doc = await PDFDocument.load(pdfBytes, {
    ignoreEncryption: true,
    updateMetadata: false,
  });
  const pageCount = doc.getPageCount();

  let imageBytes = 0;
  let imageCount = 0;
  let fontBytes = 0;
  let fontCount = 0;
  let contentBytes = 0;
  let contentCount = 0;
  let metadataBytes = 0;
  let metadataCount = 0;
  let otherStreamBytes = 0;
  let otherStreamCount = 0;

  const largeObjects: LargeObjectInfo[] = [];

  // Collect page content stream refs for classification
  const pageContentRefs = new Set<string>();
  for (const page of doc.getPages()) {
    const contents = page.node.get(PDFName.of("Contents"));
    if (contents instanceof PDFRef) {
      pageContentRefs.add(contents.toString());
    } else if (contents && typeof (contents as any).asArray === "function") {
      for (const item of (contents as any).asArray()) {
        if (item instanceof PDFRef) pageContentRefs.add(item.toString());
      }
    }
  }

  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const len = obj.contents.byteLength;
    const dict = obj.dict;
    const typeName = dict.get(PDFName.of("Type"))?.toString() || "";
    const subtypeName = dict.get(PDFName.of("Subtype"))?.toString() || "";

    if (subtypeName === "/Image") {
      imageBytes += len;
      imageCount++;
      const w = dict.get(PDFName.of("Width"))?.toString() || "?";
      const h = dict.get(PDFName.of("Height"))?.toString() || "?";
      const filter = dict.get(PDFName.of("Filter"))?.toString() || "Raw";
      largeObjects.push({
        objectNumber: ref.objectNumber,
        type: "Image",
        subtype: filter.replace("/", ""),
        bytes: len,
        detail: `${w} × ${h} px (${filter.replace("/", "")})`,
      });
    } else if (
      typeName === "/Font" ||
      subtypeName === "/Type1C" ||
      subtypeName === "/CIDFontType0C" ||
      subtypeName === "/OpenType" ||
      dict.has(PDFName.of("Length1"))
    ) {
      fontBytes += len;
      fontCount++;
      largeObjects.push({
        objectNumber: ref.objectNumber,
        type: "Embedded Font",
        bytes: len,
        detail: `Font program stream`,
      });
    } else if (typeName === "/Metadata" || subtypeName === "/XML") {
      metadataBytes += len;
      metadataCount++;
      largeObjects.push({
        objectNumber: ref.objectNumber,
        type: "XMP Metadata",
        bytes: len,
        detail: "XML metadata packet",
      });
    } else if (pageContentRefs.has(ref.toString())) {
      contentBytes += len;
      contentCount++;
      largeObjects.push({
        objectNumber: ref.objectNumber,
        type: "Page Content",
        bytes: len,
        detail: "Vector/text drawing instructions",
      });
    } else {
      otherStreamBytes += len;
      otherStreamCount++;
      largeObjects.push({
        objectNumber: ref.objectNumber,
        type: typeName ? typeName.replace("/", "") : "Stream / Form",
        bytes: len,
        detail: subtypeName ? subtypeName.replace("/", "") : "Auxiliary stream",
      });
    }
  }

  const accounted = imageBytes + fontBytes + contentBytes + metadataBytes + otherStreamBytes;
  const overheadBytes = Math.max(0, totalBytes - accounted);

  const pct = (b: number) => (totalBytes > 0 ? Math.round((b / totalBytes) * 1000) / 10 : 0);

  const categories: SizeCategoryBreakdown[] = [
    {
      id: "images",
      label: "Embedded Images",
      bytes: imageBytes,
      percent: pct(imageBytes),
      count: imageCount,
      note: `${imageCount} image object(s)`,
    },
    {
      id: "fonts",
      label: "Embedded Fonts",
      bytes: fontBytes,
      percent: pct(fontBytes),
      count: fontCount,
      note: `${fontCount} font program(s)`,
    },
    {
      id: "content",
      label: "Page Streams & Vector Graphics",
      bytes: contentBytes,
      percent: pct(contentBytes),
      count: contentCount,
      note: `${contentCount} page content stream(s)`,
    },
    {
      id: "other",
      label: "Forms, Object Streams & Color Profiles",
      bytes: otherStreamBytes,
      percent: pct(otherStreamBytes),
      count: otherStreamCount,
      note: `${otherStreamCount} auxiliary stream(s)`,
    },
    {
      id: "metadata",
      label: "Metadata & XMP",
      bytes: metadataBytes,
      percent: pct(metadataBytes),
      count: metadataCount,
      note: `${metadataCount} metadata stream(s)`,
    },
    {
      id: "overhead",
      label: "PDF Structure, XRef & Incremental History",
      bytes: overheadBytes,
      percent: pct(overheadBytes),
      count: revisionCount,
      note: `${revisionCount} EOF revision${revisionCount === 1 ? "" : "s"}`,
    },
  ].sort((a, b) => b.bytes - a.bytes);

  largeObjects.sort((a, b) => b.bytes - a.bytes);

  const recommendations: string[] = [];
  if (imageBytes > totalBytes * 0.45) {
    recommendations.push(
      `Images make up ${pct(imageBytes)}% of this PDF. Use Compress PDF (Balanced or Compact) to downsample high-DPI images.`
    );
  }
  if (revisionCount > 1) {
    recommendations.push(
      `This file contains ${revisionCount} incremental save revisions (%%EOF). Re-saving or flattening removes old edit history.`
    );
  }
  if (fontBytes > totalBytes * 0.25) {
    recommendations.push(
      `Embedded fonts account for ${pct(fontBytes)}% of the file size. Flattening or raster compression can shrink font-heavy files.`
    );
  }
  if (metadataBytes > 64 * 1024) {
    recommendations.push(
      `Large XMP metadata (${Math.round(metadataBytes / 1024)} KB) detected. Use Privacy Risk Scanner or Metadata Editor to strip hidden XML blocks.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "This PDF is already reasonably structured. Use Compress PDF if you need to meet a strict portal upload limit."
    );
  }

  return {
    totalBytes,
    pageCount,
    revisionCount,
    categories,
    largestObjects: largeObjects.slice(0, 12),
    recommendations,
  };
}
