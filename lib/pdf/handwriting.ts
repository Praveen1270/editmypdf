import { PDFDocument } from "pdf-lib";

export type PaperStyle = "ruled" | "grid" | "blank" | "vintage";
export type HandwritingFontStyle = "neat-cursive" | "casual-print" | "classic-script";

export interface HandwritingOptions {
  paper?: PaperStyle;
  fontStyle?: HandwritingFontStyle;
  inkColor?: string;
  fontSize?: number;
  lineSpacing?: number;
  jitter?: number; // 0..3
  showMarginLine?: boolean;
}

const PAPER_BG: Record<PaperStyle, string> = {
  ruled: "#fdfcf7",
  grid: "#fcfcfa",
  blank: "#ffffff",
  vintage: "#f4ebd7",
};

function fontFamilyForStyle(style: HandwritingFontStyle): string {
  if (style === "neat-cursive") {
    return `'Segoe Script', 'Bradley Hand', 'Apple Chancery', 'Comic Sans MS', cursive`;
  }
  if (style === "classic-script") {
    return `'Brush Script MT', 'Lucida Handwriting', 'Snell Roundhand', cursive`;
  }
  return `'Comic Sans MS', 'Bradley Hand', 'Chalkboard SE', cursive`;
}

function drawPaperBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  paper: PaperStyle,
  lineHeight: number,
  topMargin: number,
  leftMargin: number,
  showMarginLine: boolean
) {
  ctx.fillStyle = PAPER_BG[paper];
  ctx.fillRect(0, 0, w, h);

  if (paper === "ruled" || paper === "vintage") {
    ctx.strokeStyle = paper === "vintage" ? "rgba(130, 108, 76, 0.22)" : "rgba(110, 148, 205, 0.35)";
    ctx.lineWidth = 1;
    for (let y = topMargin; y < h - 40; y += lineHeight) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    if (showMarginLine) {
      ctx.strokeStyle = "rgba(205, 86, 86, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(leftMargin - 18, 0);
      ctx.lineTo(leftMargin - 18, h);
      ctx.stroke();
    }
  } else if (paper === "grid") {
    const step = 28;
    ctx.strokeStyle = "rgba(120, 145, 175, 0.22)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }
}

function pseudoRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Renders text onto one or more A4-proportioned HTMLCanvasElements with realistic handwriting look.
 */
export function renderTextToHandwritingCanvases(
  text: string,
  options: HandwritingOptions = {}
): HTMLCanvasElement[] {
  const {
    paper = "ruled",
    fontStyle = "neat-cursive",
    inkColor = "#1d3b8b",
    fontSize = 24,
    lineSpacing = 40,
    jitter = 1.2,
    showMarginLine = true,
  } = options;

  if (!Number.isFinite(fontSize) || fontSize < 1 || fontSize > 200 || !Number.isFinite(lineSpacing) || lineSpacing < 1 || !Number.isFinite(jitter) || jitter < 0 || jitter > 10) throw new Error("Choose a positive font size and line spacing, and jitter between 0 and 10.");
  const width = 1190;
  const height = 1684; // A4 @ 144 DPI
  const topMargin = 110;
  const bottomMargin = 90;
  const leftMargin = paper === "ruled" || paper === "vintage" ? 130 : 85;
  const rightMargin = 80;
  const maxLineW = width - leftMargin - rightMargin;

  const makeCanvas = () => {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    const ctx = c.getContext("2d")!;
    drawPaperBackground(ctx, width, height, paper, lineSpacing, topMargin, leftMargin, showMarginLine);
    ctx.font = `${fontSize}px ${fontFamilyForStyle(fontStyle)}`;
    ctx.fillStyle = inkColor;
    ctx.textBaseline = "alphabetic";
    return { c, ctx };
  };

  const canvases: HTMLCanvasElement[] = [];
  let { c, ctx } = makeCanvas();
  canvases.push(c);

  let y = topMargin;
  let charSeed = 1;

  const nextPage = () => {
    const created = makeCanvas();
    c = created.c;
    ctx = created.ctx;
    canvases.push(c);
    y = topMargin;
  };

  const drawHandwrittenLine = (line: string, baseY: number) => {
    let x = leftMargin + (pseudoRand(charSeed++) - 0.5) * jitter * 3;
    if (/[\u0600-\u0dff]/.test(line)) { ctx.fillText(line, x, baseY); return; }
    for (const { segment: ch } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(line)) {
      const dy = (pseudoRand(charSeed++) - 0.5) * jitter * 1.8;
      const angle = ((pseudoRand(charSeed++) - 0.5) * jitter * 1.4 * Math.PI) / 180;
      ctx.save();
      ctx.translate(x, baseY + dy);
      ctx.rotate(angle);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      x += ctx.measureText(ch).width + (pseudoRand(charSeed++) - 0.5) * jitter * 0.4;
    }
  };

  const paragraphs = text.replace(/\r\n/g, "\n").split("\n");
  for (const para of paragraphs) {
    if (!para.trim()) {
      y += lineSpacing;
      if (y > height - bottomMargin) nextPage();
      continue;
    }

    const words = para.split(/\s+/);
    let currentLine = "";
    for (const originalWord of words) {
      const parts: string[] = []; let part = "";
      for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(originalWord)) {
        if (part && ctx.measureText(part + segment).width > maxLineW) { parts.push(part); part = ""; }
        part += segment;
      }
      if (part) parts.push(part);
      for (const word of parts) {
      const test = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(test).width > maxLineW && currentLine) {
        if (y > height - bottomMargin) nextPage();
        drawHandwrittenLine(currentLine, y - 6);
        y += lineSpacing;
        currentLine = word;
      } else {
        currentLine = test;
      }
    }
    }
    if (currentLine) {
      if (y > height - bottomMargin) nextPage();
      drawHandwrittenLine(currentLine, y - 6);
      y += lineSpacing;
    }
  }

  return canvases;
}

export async function canvasesToPdf(canvases: HTMLCanvasElement[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const canvas of canvases) {
    const blob = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error("Canvas export failed"))), "image/jpeg", 0.92)
    );
    const img = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    const page = doc.addPage([595.28, 841.89]);
    page.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
  }
  return await doc.save({ useObjectStreams: true });
}
