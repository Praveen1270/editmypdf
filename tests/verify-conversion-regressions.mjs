import assert from "node:assert/strict";
import { PDFDocument, PDFArray, decodePDFRawStream } from "pdf-lib";
import JSZip from "jszip";
import * as XLSX from "xlsx";
import { renderTableToPdf } from "../lib/pdf/table-renderer.ts";
import { csvToPdf } from "../lib/pdf/csv-to-pdf.ts";
import { excelToPdf } from "../lib/pdf/excel-to-pdf.ts";
import { powerpointToPdf } from "../lib/pdf/powerpoint-to-pdf.ts";
import { convertImagesToPdf } from "../lib/pdf/images-to-pdf.ts";

async function pageText(bytes) {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map(page => {
    const contents = page.node.lookupMaybe(PDFName.of("Contents"), PDFArray);
    let text = "";
    if (contents) for (let i = 0; i < contents.size(); i++) {
      const stream = doc.context.lookup(contents.get(i));
      const operators = Buffer.from(decodePDFRawStream(stream).decode()).toString("latin1");
      for (const match of operators.matchAll(/<([0-9A-Fa-f]*)>\s*Tj/g)) text += Buffer.from(match[1], "hex").toString("latin1");
    }
    return text;
  });
}
import { PDFName } from "pdf-lib";

const tail = "END_OF_LONG_CELL";
const long = "0123456789".repeat(1300) + tail;
const table = await renderTableToPdf([["Heading"], [long]], { hasHeader: true });
const tablePages = await pageText(table);
assert(tablePages.length > 1, "A tall cell must continue across pages");
assert(tablePages.join("").replaceAll("Heading", "").includes(long), "Every character of a multi-page cell must survive");
assert(tablePages.every(text => text.startsWith("Heading")), "Continuation pages must repeat the header");
await assert.rejects(() => renderTableToPdf([["x"]], { fontSize: 0 }), /Font size/);

const csv = await csvToPdf('"Notes;with;semicolons",Value\n"body",123', { hasHeader: true });
const csvText = (await pageText(csv)).join("");
assert(csvText.includes("Notes;with;semicolonsValue"), "Quoted delimiters must not change detected CSV dialect");
assert(csvText.includes("body123"), "CSV columns must remain intact");

const wb = XLSX.utils.book_new();
const sheet = XLSX.utils.aoa_to_sheet([["Percent", "Currency"], [.125, 1234.5]]);
sheet.A2.z = "0.0%";
sheet.B2.z = '$#,##0.00';
XLSX.utils.book_append_sheet(wb, sheet, "Formats");
const workbook = XLSX.write(wb, { type: "array", bookType: "xlsx" });
const excel = await excelToPdf(new File([workbook], "formats.xlsx"));
const excelText = (await pageText(excel)).join("");
assert(excelText.includes("12.5%"), "Excel percentages must preserve displayed formatting");
assert(excelText.includes("$1,234.50"), "Excel currency must preserve displayed formatting");

const zip = new JSZip();
zip.file("ppt/presentation.xml", `<p:presentation><p:sldIdLst><p:sldId r:id='rSecond' id='42'/><p:sldId id='43' r:id='rFirst'/></p:sldIdLst><p:sldSz cy='6858000' cx='9144000'/></p:presentation>`);
zip.file("ppt/_rels/presentation.xml.rels", `<Relationships><Relationship Target='slides/slide2.xml' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide' Id='rSecond'/><Relationship Id='rFirst' Target='slides/slide1.xml' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide'/></Relationships>`);
zip.file("ppt/slides/slide1.xml", `<p:sld><a:t>FIRST &amp;lt; &#65; &apos;</a:t></p:sld>`);
zip.file("ppt/slides/slide2.xml", `<p:sld><a:t>SECOND</a:t></p:sld>`);
zip.file("ppt/slides/slide3.xml", `<p:sld><a:t>DELETED</a:t></p:sld>`);
const slides = await powerpointToPdf(await zip.generateAsync({ type: "uint8array" }));
const slideText = await pageText(slides);
assert.equal(slideText.length, 2, "Unreferenced slides must be excluded");
assert(slideText[0].includes("SECOND"), "PPTX output must follow presentation order");
assert(slideText[1].includes("FIRST &lt; A '"), "XML entities must decode once, including numeric entities");
const pptDoc = await PDFDocument.load(slides);
assert.equal(pptDoc.getPage(0).getWidth(), 720);
assert.equal(pptDoc.getPage(0).getHeight(), 540);
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==", "base64");
const imageFile = new File([png], "untyped-image");
const imagePdf = await convertImagesToPdf([{ id: "1", file: imageFile, name: imageFile.name, size: png.length, type: "", previewUrl: "" }], { pageSize: "a4", orientation: "portrait", margin: "normal", fit: "cover" });
const imageDoc = await PDFDocument.load(imagePdf);
const imageContents = imageDoc.getPage(0).node.lookup(PDFName.of("Contents"), PDFArray);
const imageOps = Buffer.from(decodePDFRawStream(imageDoc.context.lookup(imageContents.get(0))).decode()).toString();
assert(imageOps.includes("40 40 515.28 761.89 re\nW\nn"), "Cover images must clip to the printable rectangle");
assert.equal(imageDoc.getPageCount(), 1, "PNG files without MIME types must embed directly");
console.log("Conversion regression checks passed: long cells, repeated headers, CSV dialect, Excel formatting, slide order/dimensions, and image clipping/type detection.");
