import { PDFDocument, PDFName, PDFString, PDFDict } from "pdf-lib";
import { getPdfJs } from "./pdf-loader";
import { buildSrgbIccProfile } from "./srgb-profile";

export type PdfaMode = "archival-raster" | "vector-sanitize";

export interface PdfaValidationCheck {
  name: string;
  passed: boolean;
  detail: string;
}

export interface PdfaResult {
  bytes: Uint8Array;
  conformance: "PDF/A-1b";
  mode: PdfaMode;
  checks: PdfaValidationCheck[];
  allPassed: boolean;
}

function buildPdfaXmpMetadata(title: string, nowIso: string): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"
    xmlns:dc="http://purl.org/dc/elements/1.1/"
    xmlns:xmp="http://ns.adobe.com/xap/1.0/"
    xmlns:pdf="http://ns.adobe.com/pdf/1.3/">
   <pdfaid:part>1</pdfaid:part>
   <pdfaid:conformance>B</pdfaid:conformance>
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${esc(title)}</rdf:li></rdf:Alt></dc:title>
   <xmp:CreatorTool>EditMyPDF Archival Converter</xmp:CreatorTool>
   <xmp:CreateDate>${nowIso}</xmp:CreateDate>
   <xmp:ModifyDate>${nowIso}</xmp:ModifyDate>
   <pdf:Producer>EditMyPDF (pdf-lib)</pdf:Producer>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

function stripForbiddenPdfaCatalogEntries(doc: PDFDocument) {
  const catalog = doc.catalog;
  for (const key of ["OpenAction", "AA", "JavaScript", "AF", "Perms"]) {
    catalog.delete(PDFName.of(key));
  }
  const names = catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
  try {
    const namesDict = names;
    if (namesDict && typeof namesDict.delete === "function") {
      namesDict.delete(PDFName.of("EmbeddedFiles"));
      namesDict.delete(PDFName.of("JavaScript"));
    }
  } catch {
    /* ignore */
  }
}

export async function convertToPdfA(
  pdfBytes: Uint8Array,
  options: {
    mode?: PdfaMode;
    dpi?: number;
    title?: string;
    onProgress?: (current: number, total: number) => void;
  } = {}
): Promise<PdfaResult> {
  const { mode = "archival-raster", dpi = 200, title = "Archived Document", onProgress } = options;
  if (!Number.isFinite(dpi) || dpi < 36 || dpi > 600) throw new Error("Choose an archival resolution between 36 and 600 DPI.");

  let outDoc: PDFDocument;
  let vectorFontWarning = false;

  if (mode === "archival-raster") {
    const pdfjs = await getPdfJs();
    const task = pdfjs.getDocument({ data: pdfBytes.slice() });
    const srcDoc = await task.promise;
    const totalPages = srcDoc.numPages;
    outDoc = await PDFDocument.create();
    const scale = dpi / 72;

    try {
      for (let p = 1; p <= totalPages; p++) {
        const page = await srcDoc.getPage(p);
        const unscaled = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        if (canvas.width * canvas.height > 64_000_000) throw new Error("This page is too large. Choose a lower archival resolution.");
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas context unavailable");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx as any, viewport }).promise;

        const blob = await new Promise<Blob>((res, rej) =>
          canvas.toBlob((b) => (b ? res(b) : rej(new Error("JPEG encode failed"))), "image/jpeg", 0.92)
        );
        const jpgBytes = new Uint8Array(await blob.arrayBuffer());
        const embedded = await outDoc.embedJpg(jpgBytes);
        const outPage = outDoc.addPage([unscaled.width, unscaled.height]);
        outPage.drawImage(embedded, {
          x: 0,
          y: 0,
          width: unscaled.width,
          height: unscaled.height,
        });
        onProgress?.(p, totalPages);
        canvas.width = 0; canvas.height = 0; page.cleanup();
      }
    } finally {
      await srcDoc.destroy();
    }
  } else {
    const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
    outDoc = await PDFDocument.create();
    const indices = srcDoc.getPageIndices();
    const copied = await outDoc.copyPages(srcDoc, indices);
    copied.forEach((p, idx) => {
      outDoc.addPage(p);
      onProgress?.(idx + 1, copied.length);
    });
    // Check if source uses unembedded standard 14 fonts or transparency
    const rawText = new TextDecoder("latin1").decode(pdfBytes);
    if (/\/Subtype\s*\/Type1[\s\S]{0,160}\/BaseFont\s*\/(Helvetica|Times|Courier|Symbol|ZapfDingbats)/i.test(rawText) && !rawText.includes("/FontFile")) {
      vectorFontWarning = true;
    }
  }

  // Strip forbidden PDF/A-1b features
  stripForbiddenPdfaCatalogEntries(outDoc);

  // Set Document Info & XMP Metadata
  const now = new Date();
  const nowIso = now.toISOString();
  outDoc.setTitle(title);
  outDoc.setProducer("EditMyPDF (pdf-lib)");
  outDoc.setCreator("EditMyPDF Archival Converter");
  outDoc.setCreationDate(now);
  outDoc.setModificationDate(now);

  const xmpString = buildPdfaXmpMetadata(title, nowIso);
  const xmpBytes = new TextEncoder().encode(xmpString);
  const xmpStream = outDoc.context.stream(xmpBytes, {
    Type: "Metadata",
    Subtype: "XML",
  });
  const xmpRef = outDoc.context.register(xmpStream);
  outDoc.catalog.set(PDFName.of("Metadata"), xmpRef);

  // Attach sRGB OutputIntent with ICC Profile
  const iccBytes = buildSrgbIccProfile();
  const iccStream = outDoc.context.flateStream(iccBytes, {
    N: 3,
    Alternate: PDFName.of("DeviceRGB"),
  });
  const iccRef = outDoc.context.register(iccStream);

  const outputIntent = outDoc.context.obj({
    Type: "OutputIntent",
    S: "GTS_PDFA1",
    OutputConditionIdentifier: PDFString.of("sRGB IEC61966-2.1"),
    RegistryName: PDFString.of("http://www.color.org"),
    Info: PDFString.of("sRGB IEC61966-2.1"),
    DestOutputProfile: iccRef,
  });
  const outputIntentRef = outDoc.context.register(outputIntent);
  outDoc.catalog.set(PDFName.of("OutputIntents"), outDoc.context.obj([outputIntentRef]));

  const savedBytes = await outDoc.save({ useObjectStreams: false });

  // Structural PDF/A-1b validation pass on output bytes
  const savedCheckDoc = await PDFDocument.load(savedBytes);
  const hasMetadata = savedCheckDoc.catalog.has(PDFName.of("Metadata"));
  const hasOutputIntents = savedCheckDoc.catalog.has(PDFName.of("OutputIntents"));
  const noJsOrActions =
    !savedCheckDoc.catalog.has(PDFName.of("OpenAction")) &&
    !savedCheckDoc.catalog.has(PDFName.of("AA")) &&
    !savedCheckDoc.catalog.has(PDFName.of("JavaScript"));

  const checks: PdfaValidationCheck[] = [
    {
      name: "Independent PDF/A validation",
      passed: false,
      detail: "Structural checks cannot establish PDF/A conformance. Validate the exported file with an independent PDF/A validator before archival submission.",
    },
    {
      name: "PDF/A-1b XMP Identification",
      passed: hasMetadata && xmpString.includes("<pdfaid:part>1</pdfaid:part>"),
      detail: hasMetadata ? "XMP metadata stream with pdfaid:part=1, conformance=B attached." : "Missing XMP stream.",
    },
    {
      name: "sRGB OutputIntent & ICC Profile",
      passed: hasOutputIntents,
      detail: hasOutputIntents ? "GTS_PDFA1 sRGB IEC61966-2.1 OutputIntent embedded." : "Missing OutputIntent.",
    },
    {
      name: "No Encryption / JavaScript / Actions",
      passed: noJsOrActions && !savedCheckDoc.isEncrypted,
      detail: "Encryption, OpenAction, AA, JavaScript, and EmbeddedFiles stripped.",
    },
    {
      name: "Font Embedding & Transparency",
      passed: mode === "archival-raster" || !vectorFontWarning,
      detail:
        mode === "archival-raster"
          ? "Pages rendered to opaque RGB images without alpha transparency or unembedded fonts."
          : vectorFontWarning
          ? "Source contains unembedded standard PDF fonts; switch to Archival Rasterized mode for strict PDF/A-1b compliance."
          : "No unembedded standard Type1 fonts detected in source stream.",
    },
  ];

  return {
    bytes: savedBytes,
    conformance: "PDF/A-1b",
    mode,
    checks,
    allPassed: checks.every((c) => c.passed),
  };
}
