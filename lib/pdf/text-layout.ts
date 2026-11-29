import { PDFDocument, PDFPage, PDFFont, StandardFonts, RGB, PDFName, PDFDict, PDFHexString, PDFOperator, PDFOperatorNames, pushGraphicsState, popGraphicsState, beginText, endText, setFontAndSize, setTextMatrix, showText, setFillingColor, setGraphicsState, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import "regenerator-runtime/runtime";

export type TextStyle = "normal" | "bold" | "italic" | "mono" | "serif";
const fontFiles = ["NotoSans-Regular.ttf", "NotoSansDevanagari-Regular.ttf", "NotoSansTelugu-Regular.ttf"];
const fontBytes = new Map<string, Promise<Uint8Array>>();

/** Embedded local fallback fonts; unsupported characters fail explicitly. */
export async function createTextLayout(doc: PDFDocument, text: string) {
  const faces = {
    normal: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique), mono: await doc.embedFont(StandardFonts.Courier), serif: await doc.embedFont(StandardFonts.TimesRoman),
  };
  const supports = (font: PDFFont, char: string) => { try { font.encodeText(char); return true; } catch { return false; } };
  const needed = [...new Set(Array.from(text).filter(c => !/[\r\n\t]/.test(c) && !supports(faces.normal, c)))];
  const fallbacks: { font: PDFFont; chars: Set<number> }[] = [];
  const shapers = new Map<PDFFont, ReturnType<typeof fontkit.create>>();
  if (needed.length) {
    doc.registerFontkit(fontkit);
    for (const name of fontFiles) {
      if (name.includes("Devanagari") && !needed.some(c => /[\u0900-\u097f]/.test(c))) continue;
      if (name.includes("Telugu") && !needed.some(c => /[\u0c00-\u0c7f]/.test(c))) continue;
      if (!fontBytes.has(name)) fontBytes.set(name, fetch(`/fonts/edit-pdf/${name}`).then(async r => {
        if (!r.ok) throw new Error(`Could not load the local document font (${r.status}).`);
        return new Uint8Array(await r.arrayBuffer());
      }).catch(e => { fontBytes.delete(name); throw e; }));
      // Keep original glyph IDs: variable-font subsets can extract correctly yet paint blank glyphs.
      const font = await doc.embedFont(await fontBytes.get(name)!, { subset: false });
      shapers.set(font, fontkit.create(await fontBytes.get(name)!));
      fallbacks.push({ font, chars: new Set(font.getCharacterSet()) });
    }
  }
  const runs = (value: string, style: TextStyle) => {
    const result: { text: string; font: PDFFont }[] = [];
    for (const char of value) {
      const code = char.codePointAt(0)!;
      const font = supports(faces[style], char) ? faces[style] : fallbacks.find(f => f.chars.has(code))?.font;
      if (!font) throw new Error(`The document font cannot display “${char}” (U+${code.toString(16).toUpperCase()}).`);
      if (result.at(-1)?.font === font) result[result.length - 1].text += char;
      else result.push({ text: char, font });
    }
    return result;
  };
  const runWidth = (text: string, font: PDFFont, size: number) => {
    const shaper = shapers.get(font);
    return shaper ? shaper.layout(text).positions.reduce((width, position) => width + position.xAdvance, 0) * size / shaper.unitsPerEm : font.widthOfTextAtSize(text, size);
  };
  const measure = (value: string, size: number, style: TextStyle = "normal") => runs(value, style).reduce((w, r) => w + runWidth(r.text, r.font, size), 0);
  const draw = (page: PDFPage, value: string, x: number, y: number, size: number, style: TextStyle = "normal", color?: RGB, opacity = 1) => {
    for (const r of runs(value, style)) {
      const shaper = shapers.get(r.font);
      if (shaper) {
        const shaped = shaper.layout(r.text), scale = size / shaper.unitsPerEm;
        const fontKey = page.node.newFontDictionary(r.font.name, r.font.ref);
        const state = page.node.newExtGState("TextOpacity", doc.context.obj({ Type: "ExtGState", ca: opacity, CA: opacity }));
        const resources = page.node.Resources()!;
        let properties = resources.lookupMaybe(PDFName.of("Properties"), PDFDict);
        if (!properties) { properties = doc.context.obj({}); resources.set(PDFName.of("Properties"), properties); }
        const actualTextKey = PDFName.of(doc.context.addRandomSuffix("ActualText"));
        properties.set(actualTextKey, doc.context.obj({ ActualText: PDFHexString.fromText(r.text) }));
        page.pushOperators(pushGraphicsState(), setGraphicsState(state), setFillingColor(color ?? rgb(0,0,0)), PDFOperator.of(PDFOperatorNames.BeginMarkedContentSequence, [PDFName.of("Span"), actualTextKey]), beginText(), setFontAndSize(fontKey, size));
        let advanceX = 0, advanceY = 0;
        shaped.glyphs.forEach((glyph, index) => {
          const position = shaped.positions[index];
          page.pushOperators(setTextMatrix(1,0,0,1,x + (advanceX + position.xOffset) * scale,y + (advanceY + position.yOffset) * scale), showText(PDFHexString.of(glyph.id.toString(16).padStart(4,"0"))));
          advanceX += position.xAdvance; advanceY += position.yAdvance;
        });
        page.pushOperators(endText(), PDFOperator.of(PDFOperatorNames.EndMarkedContent), popGraphicsState());
      } else page.drawText(r.text, { x, y, size, font: r.font, color, opacity });
      x += runWidth(r.text, r.font, size);
    }
  };
  const wrap = (value: string, width: number, size: number, style: TextStyle = "normal") => {
    if (!Number.isFinite(width) || width <= 0) throw new Error("Margins leave no printable text area.");
    const lines: string[] = [];
    for (const paragraph of value.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n")) {
      let line = "";
      for (const token of paragraph.split(/(\s+)/).filter(Boolean)) {
        if (line && measure(line + token, size, style) > width) { lines.push(line.trimEnd()); line = ""; }
        const pieces = Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(token), s => s.segment);
        for (const piece of pieces) {
          if (line && measure(line + piece, size, style) > width) { lines.push(line); line = ""; }
          line += piece;
        }
      }
      lines.push(line);
    }
    return lines;
  };
  return { measure, draw, wrap };
}
