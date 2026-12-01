import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { accents, contact, content, type Draft, type Line } from "./model";

const fontFiles = new Map<string, Promise<ArrayBuffer>>();
async function localFont(doc: PDFDocument, name: string) {
  let file = fontFiles.get(name);
  if (!file) {
    file = fetch("/fonts/edit-pdf/" + name + ".ttf")
      .then((r) => {
        if (!r.ok) throw Error("Could not load the resume font.");
        return r.arrayBuffer();
      })
      .catch((error) => {
        fontFiles.delete(name);
        throw error;
      });
    fontFiles.set(name, file);
  }
  return doc.embedFont(await file, { subset: true });
}

export async function renderResume(d: Draft) {
  const doc = await PDFDocument.create();
  doc.setTitle([d.personal["Full name"], "Resume"].filter(Boolean).join(" — "));
  const academic = d.template === "Academic CV";
  const sidebar = d.template === "Sidebar";
  const colored = sidebar || d.template === "Modern";
  let regular = await doc.embedFont(
    academic ? StandardFonts.TimesRoman : StandardFonts.Helvetica,
  );
  let bold = await doc.embedFont(
    academic ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold,
  );
  const allText = [
    ...Object.values(d.personal),
    ...content(d).map((l) => l.text),
  ]
    .join(" ")
    .replace(/\s/g, " ");
  try {
    regular.encodeText(allText);
  } catch {
    const { default: fontkit } = await import("@pdf-lib/fontkit");
    doc.registerFontkit(fontkit);
    const family = /[\u0900-\u097f]/.test(allText)
      ? "NotoSansDevanagari"
      : /[\u0c00-\u0c7f]/.test(allText)
        ? "NotoSansTelugu"
        : academic
          ? "Tinos"
          : "Arimo";
    regular = await localFont(doc, family + "-Regular");
    bold = family.startsWith("Noto")
      ? regular
      : await localFont(doc, family + "-Bold");
  }
  const [w, h] = d.paper === "A4" ? [595.28, 841.89] : [612, 792];
  const rail = w * 0.32;
  const m = d.margin;
  const ink = rgb(0.133, 0.137, 0.165);
  const hex = accents[d.accent].slice(1);
  const accent = colored
    ? rgb(
        ...([0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
          number,
          number,
          number,
        ]),
      )
    : ink;
  const sheets: string[][] = [];
  const accentHex = colored ? accents[d.accent] : "#22232a";
  function pageAt(i: number) {
    if (i < doc.getPageCount()) return doc.getPage(i);
    const p = doc.addPage([w, h]);
    sheets.push(
      sidebar ? [`<rect width="${rail}" height="${h}" fill="#eeedff"/>`] : [],
    );
    if (sidebar)
      p.drawRectangle({
        x: 0,
        y: 0,
        width: rail,
        height: h,
        color: rgb(0.933, 0.929, 1),
      });
    return p;
  }
  pageAt(0);
  function column(x: number, width: number) {
    let index = 0,
      y = h - m;
    const room = (amount: number) => {
      if (y - amount < m) {
        index++;
        pageAt(index);
        y = h - m;
      }
    };
    function line(
      text: string,
      size: number,
      font: PDFFont,
      color = ink,
      center = false,
    ) {
      const step = size * d.spacing + 2;
      function draw(value: string) {
        room(step);
        const textWidth = font.widthOfTextAtSize(value, size);
        const left = x + (center ? (width - textWidth) / 2 : 0);
        pageAt(index).drawText(value, {
          x: left,
          y: y - size,
          size,
          font,
          color,
        });
        const escaped = value
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        sheets[index].push(
          `<text x="${left}" y="${h - y + size}" font-size="${size}" font-weight="${font === bold ? "bold" : "normal"}" fill="${color === accent ? accentHex : "#22232a"}" textLength="${textWidth}" lengthAdjust="spacingAndGlyphs">${escaped}</text>`,
        );
        y -= step;
      }
      for (const paragraph of text.split(/\r?\n/)) {
        let buffer = "";
        for (const word of paragraph.trim().split(/\s+/).filter(Boolean)) {
          const next = buffer ? buffer + " " + word : word;
          if (font.widthOfTextAtSize(next, size) <= width) {
            buffer = next;
            continue;
          }
          if (buffer) draw(buffer);
          buffer = "";
          for (const ch of word) {
            if (buffer && font.widthOfTextAtSize(buffer + ch, size) > width) {
              draw(buffer);
              buffer = "";
            }
            buffer += ch;
          }
        }
        if (buffer) draw(buffer);
      }
    }
    function lines(items: Line[]) {
      for (const item of items) {
        if (item.kind === "heading") {
          room(d.size * 4 + 16);
          y -= academic ? 15 : 10;
          line(item.text.toUpperCase(), d.size + 1, bold, accent);
          pageAt(index).drawLine({
            start: { x, y: y - 1 },
            end: { x: x + width, y: y - 1 },
            thickness: colored ? 1.2 : 0.55,
            color: accent,
          });
          sheets[index].push(
            `<path d="M ${x} ${h - y + 1} h ${width}" stroke="${accentHex}" stroke-width="${colored ? 1.2 : 0.55}"/>`,
          );
          y -= 6;
        } else {
          if (item.kind === "title") {
            room(d.size * 3);
            y -= 4;
          }
          line(
            (item.kind === "bullet" ? "• " : "") + item.text,
            d.size,
            item.kind === "title" ? bold : regular,
          );
        }
      }
    }
    return { line, lines };
  }
  const centered = d.template === "Classic" || academic;
  const header = column(m, sidebar ? rail - m - 12 : w - 2 * m);
  header.line(
    d.personal["Full name"] || "",
    d.size + 9,
    bold,
    accent,
    centered,
  );
  header.line(d.personal.Headline || "", d.size + 1, regular, ink, centered);
  if (sidebar) {
    header.lines([
      ...(contact(d).length
        ? [{ text: "Contact", kind: "heading" as const }]
        : []),
      ...contact(d).map((text) => ({ text, kind: "body" as const })),
      ...content(d, ["Skills"]),
    ]);
    column(rail + 18, w - rail - m - 18).lines(
      content(
        d,
        d.order.filter((k) => k !== "Skills"),
      ),
    );
  } else {
    header.line(contact(d).join("   ·   "), d.size - 1, regular, ink, centered);
    header.lines(content(d));
  }
  const printHtml =
    `<!doctype html><meta charset="utf-8"><title>Resume</title><style>@page{size:${d.paper === "A4" ? "A4" : "letter"};margin:0}body{margin:0}svg{display:block;width:${w}pt;height:${h}pt;break-after:page;font-family:${academic ? "Times New Roman,serif" : "Arial,sans-serif"}}svg:last-child{break-after:auto}</style>` +
    sheets
      .map(
        (items) =>
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${items.join("")}</svg>`,
      )
      .join("");
  return { bytes: await doc.save(), pages: doc.getPageCount(), printHtml };
}
