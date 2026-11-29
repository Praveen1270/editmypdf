import { PDFDocument, PDFName, PDFDict, PDFArray } from "pdf-lib";

export type RiskLevel = "high" | "medium" | "low";

export interface PrivacyFinding {
  id: string;
  category: string;
  level: RiskLevel;
  title: string;
  detail: string;
  removable: boolean;
}

export interface PrivacyScanResult {
  findings: PrivacyFinding[];
  cleanedBytes?: Uint8Array;
}

const STATE_CODES = new Set([
  "01","02","03","04","05","06","07","08","09","10","11","12","13","14","15","16","17","18","19","20",
  "21","22","23","24","25","26","27","28","29","30","31","32","33","34","35","36","37","38",
]);

/**
 * Scans a PDF for hidden data and optionally produces a cleaned copy.
 */
export async function scanPdfPrivacy(
  pdfBytes: Uint8Array,
  options: { clean?: boolean } = {}
): Promise<PrivacyScanResult> {
  const findings: PrivacyFinding[] = [];
  const doc = await PDFDocument.load(pdfBytes, { updateMetadata: false });

  // Info dictionary
  const metaFields: [string, string | undefined][] = [
    ["Title", doc.getTitle()],
    ["Author", doc.getAuthor()],
    ["Subject", doc.getSubject()],
    ["Keywords", Array.isArray(doc.getKeywords()) ? (doc.getKeywords() as unknown as string[]).join(", ") : (doc.getKeywords() as string)],
    ["Creator", doc.getCreator()],
    ["Producer", doc.getProducer()],
  ];
  for (const [name, val] of metaFields) {
    if (val && String(val).trim()) {
      findings.push({
        id: `meta-${name.toLowerCase()}`,
        category: "Metadata",
        level: name === "Author" || name === "Creator" ? "medium" : "low",
        title: `${name} field present`,
        detail: `"${String(val).slice(0, 120)}"`,
        removable: true,
      });
    }
  }
  if (doc.getCreationDate() || doc.getModificationDate()) {
    findings.push({
      id: "meta-dates",
      category: "Metadata",
      level: "low",
      title: "Creation / modification dates present",
      detail: "Timestamps can reveal when and where the document was created.",
      removable: true,
    });
  }

  // Embedded files / attachments
  try {
    const names = doc.catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
    if (names?.has(PDFName.of("EmbeddedFiles")) || doc.catalog.has(PDFName.of("AF"))) {
      findings.push({
        id: "attachments",
        category: "Attachments",
        level: "medium",
        title: "Embedded files / attachments detected",
        detail: "The document contains embedded files that may carry hidden data.",
        removable: true,
      });
    }
  } catch {
    /* ignore */
  }

  // JavaScript actions
  try {
    const catalog: any = doc.catalog;
    if (catalog.has(PDFName.of("OpenAction")) || catalog.has(PDFName.of("AA")) || catalog.has(PDFName.of("Names"))) {
      const names = catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
      const hasJs = names && typeof names.has === "function" && names.has(PDFName.of("JavaScript"));
      if (catalog.has(PDFName.of("OpenAction")) || catalog.has(PDFName.of("AA")) || hasJs) {
        findings.push({
          id: "javascript",
          category: "Scripts",
          level: "high",
          title: "JavaScript actions present",
          detail: "Embedded scripts can execute when the document is opened.",
          removable: true,
        });
      }
    }
  } catch {
    /* ignore */
  }

  // XFA
  try {
    const form: any = (doc as any).getForm?.();
    if (form?.hasXFA?.()) {
      findings.push({
        id: "xfa",
        category: "Forms",
        level: "medium",
        title: "XFA (XML Forms Architecture) data present",
        detail: "Extended form data may contain hidden fields.",
        removable: true,
      });
    }
  } catch {
    /* ignore */
  }

  // Form fields (hidden fields)
  try {
    const form: any = (doc as any).getForm?.();
    const fields = form?.getFields?.() || [];
    if (fields.length > 0) {
      findings.push({
        id: "form-fields",
        category: "Forms",
        level: "low",
        title: `${fields.length} form field(s) present`,
        detail: "Form fields may contain default values or hidden data.",
        removable: true,
      });
    }
  } catch {
    /* ignore */
  }

  // Annotations
  let annotCount = 0;
  for (const page of doc.getPages()) {
    try {
      const annots = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
      if (annots && typeof annots.size === "function") annotCount += annots.size();
    } catch {
      /* ignore */
    }
  }
  if (annotCount > 0) {
    findings.push({
      id: "annotations",
      category: "Annotations",
      level: "low",
      title: `${annotCount} annotation(s) present`,
      detail: "Comments, highlights and stamps may contain sensitive notes.",
      removable: true,
    });
  }

  // External links / URIs
  try {
    const { getPdfJs } = await import("./pdf-loader");
    const pdfjs = await getPdfJs();
    const task = pdfjs.getDocument({ data: pdfBytes.slice() });
    const srcDoc = await task.promise;
    let linkCount = 0;
    for (let i = 1; i <= srcDoc.numPages; i++) {
      const page = await srcDoc.getPage(i);
      const annots = await page.getAnnotations();
      for (const a of annots) {
        if (a.url || a.dest) linkCount++;
      }
    }
    await srcDoc.destroy();
    if (linkCount > 0) {
      findings.push({
        id: "links",
        category: "Links",
        level: "low",
        title: `${linkCount} link(s) / external references`,
        detail: "Hyperlinks may leak navigation targets.",
        removable: true,
      });
    }
  } catch {
    /* ignore */
  }

  // Image EXIF check (best-effort: flag if images present)
  try {
    // pdf-lib doesn't expose image XObjects easily; flag generically
    const pdfText = new TextDecoder("latin1").decode(pdfBytes);
    const hasImages = pdfText.includes("/Image");
    if (hasImages) {
      findings.push({
        id: "images-exif",
        category: "Images",
        level: "medium",
        title: "Embedded images present (not inspected for EXIF)",
        detail: "Image metadata is not inspected or removed by this scan. Review images separately.",
        removable: false,
      });
    }
  } catch {
    /* ignore */
  }

  let cleanedBytes: Uint8Array | undefined;
  if (options.clean) {
    // Produce cleaned copy
    const cleanDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    // Clear info dict
    cleanDoc.setTitle("");
    cleanDoc.setAuthor("");
    cleanDoc.setSubject("");
    cleanDoc.setKeywords([]);
    cleanDoc.setCreator("");
    cleanDoc.setProducer("");
    // Remove annotations
    for (const page of cleanDoc.getPages()) {
      try {
        (page.node as any).delete(PDFName.of("Annots"));
      } catch {
        /* ignore */
      }
    }
    // Remove scripts/actions
    try {
      const catalog: any = cleanDoc.catalog;
      if (catalog.has(PDFName.of("OpenAction"))) catalog.delete(PDFName.of("OpenAction"));
      if (catalog.has(PDFName.of("AA"))) catalog.delete(PDFName.of("AA"));
      if (catalog.has(PDFName.of("Names"))) {
        const names = catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
        if (names && typeof names.delete === "function") names.delete(PDFName.of("JavaScript"));
      }
    } catch {
      /* ignore */
    }
    // Remove XFA
    try {
      const form: any = (cleanDoc as any).getForm?.();
      form?.removeXFA?.();
    } catch {
      /* ignore */
    }
    // Remove document metadata streams, attachments and fields marked removable.
    cleanDoc.catalog.delete(PDFName.of("Metadata"));
    cleanDoc.catalog.delete(PDFName.of("AF"));
    cleanDoc.catalog.delete(PDFName.of("AcroForm"));
    const names = cleanDoc.catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
    names?.delete(PDFName.of("EmbeddedFiles"));
    const info = cleanDoc.context.lookup(cleanDoc.context.trailerInfo.Info);
    if (info instanceof PDFDict) { info.delete(PDFName.of("CreationDate")); info.delete(PDFName.of("ModDate")); }
    // Images are deliberately left intact and are reported as non-removable.
    cleanedBytes = await cleanDoc.save({ useObjectStreams: true });
  }

  return { findings, cleanedBytes };
}