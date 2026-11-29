import { getPdfJs } from "./pdf-loader";

export interface LeakedTextFinding {
  pageNumber: number;
  text: string;
  source: "dark-box" | "redact-annotation";
}

export interface RedactionAuditReport {
  pageCount: number;
  eofRevisions: number;
  unappliedRedactAnnotations: number;
  darkOverlayCount: number;
  leakedFindings: LeakedTextFinding[];
  status: "clean" | "warning" | "leaked";
  summary: string;
}

function rectsOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Inspects a PDF locally for:
 * 1. Recoverable text sitting underneath dark/black rectangles or annotations.
 * 2. Unapplied /Redact annotations.
 * 3. Multiple %%EOF incremental revisions.
 */
export async function checkPdfRedactions(pdfBytes: Uint8Array): Promise<RedactionAuditReport> {
  const rawText = new TextDecoder("latin1").decode(pdfBytes);
  const eofMatches = rawText.match(/%%EOF/g);
  const eofRevisions = eofMatches ? eofMatches.length : 1;

  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await task.promise;
  const pageCount = doc.numPages;
  const OPS = pdfjs.OPS;

  let unappliedRedactAnnotations = 0;
  let darkOverlayCount = 0;
  const leakedFindings: LeakedTextFinding[] = [];

  try {
    for (let p = 1; p <= pageCount; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const textBoxes = (tc.items as any[])
        .filter((item) => item.str && item.str.trim() && item.transform)
        .map((item) => {
          const h = Math.abs(item.height || item.transform[3] || 10);
          const w = Math.max(4, item.width || String(item.str).length * h * 0.5);
          return {
            str: String(item.str).trim(),
            x: item.transform[4],
            y: item.transform[5],
            w,
            h,
          };
        });

      const darkBoxes: { x: number; y: number; w: number; h: number; source: "dark-box" | "redact-annotation" }[] = [];

      // Check annotations (unapplied Redact annotations & dark Square/Ink annotations)
      try {
        const annots = await page.getAnnotations();
        for (const a of annots as any[]) {
          if (a.subtype === "Redact") {
            unappliedRedactAnnotations++;
            if (Array.isArray(a.rect) && a.rect.length === 4) {
              darkBoxes.push({
                x: Math.min(a.rect[0], a.rect[2]),
                y: Math.min(a.rect[1], a.rect[3]),
                w: Math.abs(a.rect[2] - a.rect[0]),
                h: Math.abs(a.rect[3] - a.rect[1]),
                source: "redact-annotation",
              });
            }
          }
        }
      } catch {
        /* ignore annotation errors */
      }

      // Inspect operator list for dark filled rectangles
      try {
        const opList = await page.getOperatorList();
        let isDarkFill = true; // default PDF fill is black (0,0,0)
        const pendingRects: { x: number; y: number; w: number; h: number }[] = [];

        for (let i = 0; i < opList.fnArray.length; i++) {
          const fn = opList.fnArray[i];
          const args = opList.argsArray[i];

          if (fn === OPS.setFillRGBColor && Array.isArray(args)) {
            const r = Number(args[0] ?? 0);
            const g = Number(args[1] ?? 0);
            const b = Number(args[2] ?? 0);
            // Handles both normalized 0..1 and 0..255 forms
            const maxC = Math.max(r, g, b);
            isDarkFill = maxC <= 1 ? r < 0.25 && g < 0.25 && b < 0.25 : r < 64 && g < 64 && b < 64;
          } else if (fn === OPS.setFillGray && Array.isArray(args)) {
            isDarkFill = Number(args[0] ?? 0) < 0.25;
          } else if (fn === OPS.rectangle && Array.isArray(args) && args.length >= 4) {
            pendingRects.push({
              x: Number(args[0]),
              y: Number(args[1]),
              w: Math.abs(Number(args[2])),
              h: Math.abs(Number(args[3])),
            });
          } else if (fn === OPS.constructPath && Array.isArray(args) && Array.isArray(args[0])) {
            const subOps = args[0] as number[];
            const coords = (args[1] as number[]) || [];
            if (subOps.includes(OPS.rectangle) && coords.length >= 4) {
              pendingRects.push({
                x: Number(coords[0]),
                y: Number(coords[1]),
                w: Math.abs(Number(coords[2])),
                h: Math.abs(Number(coords[3])),
              });
            }
          } else if (
            fn === OPS.fill ||
            fn === OPS.eoFill ||
            fn === OPS.fillStroke ||
            fn === OPS.eoFillStroke
          ) {
            if (isDarkFill && pendingRects.length > 0) {
              for (const r of pendingRects) {
                if (r.w >= 12 && r.h >= 7 && r.w < 580 && r.h < 250) {
                  darkOverlayCount++;
                  darkBoxes.push({ ...r, source: "dark-box" });
                }
              }
            }
            pendingRects.length = 0;
          } else if (fn === OPS.stroke || fn === OPS.closeStroke || fn === OPS.endPath) {
            pendingRects.length = 0;
          }
        }
      } catch {
        /* ignore operator list errors */
      }

      // Check overlap between darkBoxes and textBoxes
      const seenPageText = new Set<string>();
      for (const box of darkBoxes) {
        for (const tb of textBoxes) {
          if (rectsOverlap(box, tb)) {
            const key = `${tb.str}:${box.source}`;
            if (!seenPageText.has(key)) {
              seenPageText.add(key);
              leakedFindings.push({
                pageNumber: p,
                text: tb.str,
                source: box.source,
              });
            }
          }
        }
      }
    }
  } finally {
    await doc.destroy();
  }

  let status: RedactionAuditReport["status"] = "clean";
  let summary = "No recoverable text under dark rectangles or unapplied redaction marks was detected.";

  if (leakedFindings.length > 0 || unappliedRedactAnnotations > 0) {
    status = "leaked";
    summary = `Detected ${leakedFindings.length} recoverable text snippet(s) behind overlays and ${unappliedRedactAnnotations} unapplied redaction annotation(s).`;
  } else if (eofRevisions > 1) {
    status = "warning";
    summary = `No overlaid text leaks found, but ${eofRevisions} incremental %%EOF save revisions exist in the file.`;
  }

  return {
    pageCount,
    eofRevisions,
    unappliedRedactAnnotations,
    darkOverlayCount,
    leakedFindings,
    status,
    summary,
  };
}
