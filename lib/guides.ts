import { SITE_CONFIG } from "./site-config";

export const languages = ["en", "es"] as const;
type Language = typeof languages[number];
type Paper = readonly [string, number, number];

// Portrait dimensions in PDF points, consistent with pdf-lib PageSizes.
const papers: Paper[] = [
  ["A4", 595.28, 841.89], ["Letter", 612, 792], ["Legal", 612, 1008],
  ["A3", 841.89, 1190.55], ["A5", 419.53, 595.28], ["Tabloid", 792, 1224],
  ["A6", 297.64, 419.53], ["A2", 1190.55, 1683.78], ["A1", 1683.78, 2383.94],
  ["A0", 2383.94, 3370.39], ["B5", 498.9, 708.66], ["B4", 708.66, 1000.63],
  ["B3", 1000.63, 1417.32], ["B6", 354.33, 498.9], ["Folio", 612, 936],
  ["SRA3", 907.09, 1275.59], ["SRA4", 637.8, 907.09],
];
const launch = "2026-11-30";
const week = 7 * 86400000;
type Topic = { slug: string; date: string; pair?: [Paper, Paper] };
const topics: Topic[] = [
  { slug: "print-checklist", date: launch },
  { slug: "scanned-handout", date: launch },
];
let pairs = 0;
for (const [i, paper] of papers.entries()) {
  for (const earlier of papers.slice(0, i)) {
    for (const pair of [[earlier, paper], [paper, earlier]] as [Paper, Paper][]) {
      const date = new Date(Date.parse(launch) + Math.floor(pairs++ / 8) * week);
      topics.push({ slug: pair.map(p => p[0].toLowerCase()).join("-to-"), date: date.toISOString().slice(0, 10), pair });
    }
  }
}

function title(topic: Topic, lang: Language) {
  if (topic.slug === "scanned-handout") return lang === "en" ? "3 ways to fix a scanned PDF handout" : "3 formas de corregir un PDF escaneado";
  if (!topic.pair) return lang === "en" ? "3 PDF checks before printing" : "3 comprobaciones antes de imprimir un PDF";
  const [[from], [to]] = topic.pair;
  return lang === "en" ? `Resize a PDF from ${from} to ${to}` : `Cómo cambiar un PDF de ${from} a ${to}`;
}

function publicationCutoff() {
  if (process.env.NODE_ENV === "development") return topics[topics.length - 1].date;
  // Production releases are explicit. Keep the first batch live until the next release.
  return launch;
}

export function guideEntries(today = publicationCutoff()) {
  if (today < launch) return [];
  return languages.flatMap(lang => {
    const released = topics.filter(topic => topic.date <= today);
    return [
      { path: `/guides/${lang}`, title: lang === "en" ? "PDF print guides" : "Guías de impresión en PDF", date: released.at(-1)?.date ?? launch },
      ...released.map(topic => ({ path: `/guides/${lang}/${topic.slug}`, title: title(topic, lang), date: topic.date })),
    ];
  });
}

function conversion([source, target]: [Paper, Paper], lang: Language) {
  const [from, w, h] = source;
  const [to, tw, th] = target;
  const scale = Math.min(tw / w, th / h);
  const num = (n: number) => n.toLocaleString(lang, {maximumFractionDigits: 2, useGrouping: false});
  const size = (x: number, y: number) => `${num(x)} × ${num(y)} pt`;
  const side = num(Math.max(0, tw - w * scale) / 2);
  const end = num(Math.max(0, th - h * scale) / 2);
  const preset = ["Letter", "Legal", "A4", "A3"].includes(to);
  if (lang === "es") return {
    summary: `Para que una página ${from} quepa entera en ${to}, la escala es del ${num(scale * 100)} %. La página resultante mide ${size(tw, th)} en vertical.`,
    body: `## Medidas después del ajuste

El área visible original de ${size(w, h)} ocupará ${size(w * scale, h * scale)}. Al centrarla, se añaden ${side} pt a cada lado y ${end} pt arriba y abajo. Los márgenes que ya tuviera el documento quedan dentro de esa área.

## Cómo obtener ese tamaño

1. Abre [Cambiar tamaño de PDF](/resize-pdf) y selecciona el archivo.
2. Elige ${preset ? to : `«Custom Dimensions» e introduce ${num(tw)} pt de ancho y ${num(th)} pt de alto`}. Con «Auto», las páginas horizontales conservan su orientación.
3. Descarga la copia y comprueba el tamaño en las propiedades del PDF. Un texto de 12 pt medirá aproximadamente ${num(12 * scale)} pt. Si imprimes a tamaño real, revisa que el contenido quede dentro del área imprimible.`,
  };
  return {
    summary: `Fit the entire ${from} page onto ${to} at ${num(scale * 100)}% scale. Check the margins before printing. The resulting portrait PDF page measures ${size(tw, th)}.`,
    body: `## Where the margins go

The original visible area of ${size(w, h)} occupies ${size(w * scale, h * scale)} after resizing. Centering it adds ${side} pt on each side and ${end} pt at the top and bottom. Any margins already in the document sit inside that area.

## Get this page size

1. Open [Resize PDF](/resize-pdf) and select your file.
2. Choose ${preset ? to : `Custom Dimensions and enter ${num(tw)} pt wide by ${num(th)} pt high`}. Leave orientation on Auto to preserve landscape pages.
3. Download the copy and check the page dimensions in its properties. A 12 pt label now measures approximately ${num(12 * scale)} pt. When printing at actual size, check that the content fits inside the printer’s printable area.`,
  };
}

function checklist(lang: Language, slug: string) {
  if (slug === "scanned-handout") return lang === "en" ? {
    summary: "For a scan that reads poorly on paper, check for sideways pages, dark scanner edges and two-page spreads before shrinking the whole document.",
    body: `1. **Turn sideways sheets upright.** In [Rotate PDF](/rotate-pdf), change only the affected pages. Check a heading on the first and last rotated sheets.
2. **Trim scanner borders.** Open [Crop PDF](/crop-pdf) and place the crop inside the dark edge. Check the page number and any handwritten notes near the corners.
3. **Separate facing pages.** If a scan shows two book pages on one PDF page, use [Split PDF in Half](/split-pdf-in-half). Preview the cut at the binding and verify the reading order before printing.`,
  } : {
    summary: "Si el escaneo se lee mal en papel, busca páginas giradas, bordes oscuros y páginas dobles antes de reducir el documento entero.",
    body: `1. **Endereza las hojas de lado.** En [Girar PDF](/rotate-pdf), selecciona solo las páginas afectadas. Revisa un encabezado en la primera y en la última hoja girada.
2. **Recorta los bordes del escáner.** Abre [Recortar PDF](/crop-pdf) y sitúa el recorte dentro de la franja oscura. Comprueba que se vean el número de página y las notas manuscritas de las esquinas.
3. **Separa las páginas enfrentadas.** Si una hoja del PDF contiene dos páginas de un libro, usa [Dividir PDF por la mitad](/split-pdf-in-half). Revisa el corte junto al lomo y el orden de lectura antes de imprimir.`,
  };
  return lang === "en" ? {
    summary: "Check the paper size, orientation and page order in the print preview. For handouts, also check the smallest text on a test sheet.",
    body: `1. **Match the paper in the tray.** If the PDF mixes Letter and Legal, preview a page of each size. [Resize the pages](/resize-pdf) to make a copy for one paper size.
2. **Check the direction of each scan.** A landscape chart may be correct while a sideways receipt needs a quarter turn. [Rotate the affected pages](/rotate-pdf) and check their thumbnails.
3. **Read one sheet at the final scale.** For a handout, [place multiple pages on each sheet](/multiple-pages-per-sheet) and print one sample. Check the reading order and smallest caption before printing the rest.`,
  } : {
    summary: "Comprueba el papel, la orientación y el orden de las páginas en la vista previa. Si imprimes varias páginas por hoja, lee el texto más pequeño en una copia de prueba.",
    body: `1. **Comprueba el papel de la bandeja.** Si el PDF combina páginas Letter y Legal, revisa una de cada tamaño. Puedes [ajustar las páginas](/resize-pdf) para obtener una copia de tamaño uniforme.
2. **Revisa la orientación de los escaneos.** Un gráfico horizontal puede estar bien colocado mientras que un recibo de lado necesita un cuarto de vuelta. [Gira las páginas afectadas](/rotate-pdf) y revisa las miniaturas.
3. **Lee una hoja a escala final.** Para preparar apuntes, [coloca varias páginas por hoja](/multiple-pages-per-sheet) e imprime una muestra. Comprueba el orden de lectura y el pie de foto más pequeño antes de imprimir las demás.`,
  };
}

export function getGuide(path: string, today = publicationCutoff()) {
  const match = /^\/guides\/(en|es)(?:\/([a-z0-9-]+))?$/.exec(path);
  if (!match || today < launch) return null;
  const lang = match[1] as Language;
  const en = lang === "en";
  const slug = match[2];
  const released = topics.filter(topic => topic.date <= today);
  const topic = released.find(t => t.slug === slug);
  if (slug && !topic) return null;

  const heading = topic ? title(topic, lang) : en ? "PDF print guides" : "Guías de impresión en PDF";
  const {summary, body} = topic ? (topic.pair ? conversion(topic.pair, lang) : checklist(lang, topic.slug)) : {
    summary: en ? "Find the scale and margins for your paper sizes, then use the print checklist to check page orientation, reading order and text size on a test sheet." : "Consulta la escala y los márgenes para cada tamaño de papel y revisa la orientación, el orden de las páginas y el tamaño del texto antes de imprimir una copia.",
    body: released.map(t => `- [${title(t, lang)}](${path}/${t.slug})`).join("\n"),
  };
  const published = topic?.date ?? launch;
  const modified = topic?.date ?? released.at(-1)?.date ?? launch;
  const alternate = path.replace(`/guides/${lang}`, en ? "/guides/es" : "/guides/en");
  const related = [`[${en ? "Español" : "English"}](${alternate})`];
  if (topic) related.push(`[${en ? "All print guides" : "Todas las guías"}](/guides/${lang})`);
  if (topic?.pair) related.push(`[${title(topics[0], lang)}](/guides/${lang}/print-checklist)`);
  const byline = en ? `By ${SITE_CONFIG.author} · Published ${published} · Updated ${modified}`
    : `Por ${SITE_CONFIG.author} · Publicado el ${published} · Actualizado el ${modified}`;
  const markdown = [`# ${heading}`, summary, byline, body, related.join(" · ")].join("\n\n") + "\n";
  return { title: heading, summary, markdown, published, modified, lang, alternate, isArticle: !!topic };
}
