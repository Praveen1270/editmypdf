import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
} from "docx";
import { getPdfJs } from "./pdf-loader";

export interface PdfToWordOptions {
  mode?: "fidelity" | "flow";
}

/**
 * Converts a PDF's text layer into a formatted .docx file with fidelity or flow layout.
 */
export async function pdfToWord(
  pdfBytes: Uint8Array,
  options: PdfToWordOptions = {}
): Promise<Uint8Array> {
  const { mode = "flow" } = options;
  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await task.promise;
  try {
  const totalPages = doc.numPages;

  const sections: any[] = [];

  for (let p = 1; p <= totalPages; p++) {
    const page = await doc.getPage(p);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();
    const items = (textContent.items as any[]).filter(i => i.transform && typeof i.str === "string");

    // Sort items: top-to-bottom (descending y), then left-to-right (ascending x)
    const sorted = [...items].sort((a, b) => {
      const ay = a.transform[5],
        by = b.transform[5];
      if (Math.abs(ay - by) > 4) return by - ay;
      return a.transform[4] - b.transform[4];
    });

    interface LineData {
      text: string;
      x: number;
      y: number;
      size: number;
      bold: boolean;
      italic: boolean;
    }

    const lines: LineData[] = [];
    let curLine = "";
    let curX = 0;
    let curY = 0;
    let curSize = 11;
    let curBold = false;
    let curItalic = false;
    let lastY: number | null = null;

    const flushLine = () => {
      if (curLine.trim()) {
        lines.push({
          text: curLine.trim(),
          x: curX,
          y: curY,
          size: curSize,
          bold: curBold,
          italic: curItalic,
        });
      }
      curLine = "";
    };

    for (const item of sorted) {
      const x = item.transform[4] || 0;
      const y = item.transform[5] || 0;
      const size = Math.abs(item.transform[0]) || 11;
      const fontName = (item.fontName || "").toLowerCase();
      const bold = fontName.includes("bold");
      const italic = fontName.includes("italic") || fontName.includes("oblique");

      if (lastY !== null && Math.abs(y - lastY) > 4) {
        flushLine();
        curX = x;
        curY = y;
      } else if (curLine.length === 0) {
        curX = x;
        curY = y;
      }

      curLine += (item.str || "") + " ";
      curSize = size;
      curBold = bold;
      curItalic = italic;
      lastY = y;
    }
    flushLine();

    const pageParagraphs: Paragraph[] = [];

    if (mode === "fidelity") {
      // FIDELITY MODE: Maintain position indents and page geometry
      for (const ln of lines) {
        const leftIndentTwips = Math.max(0, Math.round(ln.x * 15)); // convert PDF pt to Word twips (1 pt = 20 twips)
        pageParagraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: ln.text,
                bold: ln.bold,
                italics: ln.italic,
                size: Math.round(ln.size * 2), // Word half-points
              }),
            ],
            indent: { left: leftIndentTwips },
            spacing: { after: 60, line: 240 },
          })
        );
      }

      sections.push({
        properties: {
          page: {
            size: {
              width: Math.round(viewport.width * 20),
              height: Math.round(viewport.height * 20),
            },
            margin: {
              top: 720,
              bottom: 720,
              left: 720,
              right: 720,
            },
          },
        },
        children: pageParagraphs.length > 0 ? pageParagraphs : [new Paragraph({ children: [new TextRun("")] })],
      });
    } else {
      // FLOW MODE: Group adjacent lines into flowing paragraphs with headings
      let flowParaText = "";
      let flowParaSize = 11;
      let flowParaBold = false;
      let flowParaItalic = false;

      const flushFlowPara = () => {
        if (!flowParaText.trim()) return;
        let heading: (typeof HeadingLevel)[keyof typeof HeadingLevel] | undefined;
        if (flowParaSize >= 18) heading = HeadingLevel.HEADING_1;
        else if (flowParaSize >= 15) heading = HeadingLevel.HEADING_2;
        else if (flowParaSize >= 13) heading = HeadingLevel.HEADING_3;

        pageParagraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: flowParaText.trim(),
                bold: flowParaBold,
                italics: flowParaItalic,
                size: Math.round(flowParaSize * 2),
              }),
            ],
            heading,
            spacing: { after: 120, line: 276 },
          })
        );
        flowParaText = "";
      };

      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        const prev = i > 0 ? lines[i - 1] : null;

        // Start new paragraph if font size differs significantly or large vertical gap
        const isNewPara =
          !prev ||
          Math.abs(ln.size - prev.size) > 1.5 ||
          ln.bold !== prev.bold ||
          Math.abs(prev.y - ln.y) > ln.size * 2.2;

        if (isNewPara) {
          flushFlowPara();
          flowParaText = ln.text;
          flowParaSize = ln.size;
          flowParaBold = ln.bold;
          flowParaItalic = ln.italic;
        } else {
          flowParaText += " " + ln.text;
        }
      }
      flushFlowPara();

      // Page break between pages in flow mode
      if (p < totalPages && pageParagraphs.length > 0) {
        pageParagraphs.push(
          new Paragraph({
            children: [new TextRun({ text: "", break: 1 })],
            pageBreakBefore: false,
          })
        );
      }

      if (sections.length === 0) {
        sections.push({ children: pageParagraphs });
      } else {
        sections[0].children.push(...pageParagraphs);
      }
    }
  }



  const document = new Document({ sections });
  const buffer = await Packer.toBuffer(document);
  return new Uint8Array(buffer);
  } finally { await doc.destroy(); }
}
