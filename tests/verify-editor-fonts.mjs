import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PDFDocument, PDFName, PDFDict, StandardFonts } from 'pdf-lib';
import { editorFontFamily, matchBundledFontId, sourceFontId } from '../lib/pdf/edit-pdf/font-matching.ts';
import { exportEditedPdf } from '../lib/pdf/edit-pdf/save.ts';
import { extractPageBlocks } from '../lib/pdf/edit-pdf/text-extraction.ts';
const sans={matchedFontId:'Arimo',bold:false,fontName:'Helvetica',fontFamily:'sans-serif'};
assert(editorFontFamily(sans,{fontId:'Arimo'}).startsWith('"Arimo"'),'Generic sans-serif metadata must not select a serif preview');
assert(editorFontFamily(sans,{fontId:'Tinos'}).startsWith('"Tinos"'),'An explicit font selection must win over source metadata');
assert(editorFontFamily({...sans,matchedFontId:'Tinos',fontName:'TimesNewRoman'},{fontId:'Arimo'}).startsWith('"Arimo"'));
assert(editorFontFamily({...sans,matchedFontId:'Caladea'},{fontId:'Caladea'}).startsWith('"Caladea"'),'Cambria must not be rendered as Times');
assert(editorFontFamily({...sans,matchedFontId:'Tinos'},{fontId:'embedded:Original Times'}).startsWith('"Original Times"'));
assert.equal(matchBundledFontId('ExampleSans-Serif-Regular'),'Arimo');
const doc=await PDFDocument.create();doc.addPage([400,600]).drawText('Original sans-serif text',{x:40,y:500});const bytes=await doc.save();
for(const [selected,stale,expected] of [['Tinos','Arimo','Tinos-BoldItalic'],['Arimo','Tinos','Arimo-BoldItalic'],['Carlito','Tinos','Carlito-BoldItalic'],['std-Times-Roman','Arimo','Times-BoldItalic']]){
 const overlay={id:'edit',kind:'edit',pageKey:'p1',blockId:'b1',text:'Edited font retained',fontId:selected,saveFontId:stale,fontSize:12,colorHex:'#000000',bold:true,italic:true,underline:false,align:'left',x:40,y:500,wrapW:300,rotation:0,lineHeight:15,bgHex:'#ffffff',fallbackNotice:false};
 const out=await exportEditedPdf({originalBytes:bytes,pages:[{key:'p1',src:{kind:'orig',index:0},width:400,height:600,srcRotation:0,rotateDelta:0}],overlays:[overlay],fills:[],blockBoxById:new Map([['b1',{x:40,y:495,w:300,h:20}]]),embeddedBytesByBlock:new Map(),fontBytesProvider:async path=>new Uint8Array(await readFile(new URL('../public'+path,import.meta.url)))});
 const result=await PDFDocument.load(out),fonts=result.getPage(0).node.Resources().lookup(PDFName.of('Font'),PDFDict);
 const names=fonts.entries().map(([,ref])=>result.context.lookup(ref,PDFDict).get(PDFName.of('BaseFont'))?.toString()||'');
 assert(names.some(name=>name.includes(expected)),'Export must use the selected '+selected+' weight/style instead of stale '+stale);
}

const mixed = await PDFDocument.create();
const page = mixed.addPage([400, 600]);
const helvetica = await mixed.embedFont(StandardFonts.Helvetica);
const times = await mixed.embedFont(StandardFonts.TimesRomanBoldItalic);
const left = "Sans text";
const right = "Serif text";
page.drawText(left, { x: 40, y: 500, size: 12, font: helvetica });
page.drawText(right, { x: 42 + helvetica.widthOfTextAtSize(left, 12), y: 500, size: 12, font: times });
const mixedBytes = await mixed.save();
const pdfjs = await import("pdfjs-dist");
const openPdf = data => pdfjs.getDocument({
  data: data.slice(),
  fontExtraProperties: true,
  standardFontDataUrl: process.cwd().replaceAll("\\", "/") + "/node_modules/pdfjs-dist/standard_fonts/",
}).promise;
const mixedDoc = await openPdf(mixedBytes);
const { blocks } = await extractPageBlocks(pdfjs, mixedDoc, 1);
await mixedDoc.destroy();
assert.deepEqual(blocks.map(block => block.text.trim()), [left, right], "Adjacent fonts must remain separate text blocks");
assert.equal(sourceFontId(blocks[0]), "std-Helvetica");
assert.equal(sourceFontId(blocks[1]), "std-Times-Roman");
assert.equal(blocks[1].bold && blocks[1].italic, true);

const fontBytesProvider = async path => new Uint8Array(await readFile(new URL("../public" + path, import.meta.url)));
const [source] = blocks;
const edit = {
  id: "edit", kind: "edit", pageKey: "p1", blockId: source.id,
  text: "Edited Hebrew א ending", fontId: "embedded:Carlito-Regular", saveFontId: "Arimo",
  fontSize: source.fontSize, colorHex: source.colorHex, bold: false, italic: false,
  underline: false, align: "left", x: source.x, y: source.y, wrapW: source.boxW,
  rotation: 0, lineHeight: source.lineHeight, bgHex: "#ffffff", fallbackNotice: false,
};
const out = await exportEditedPdf({
  originalBytes: mixedBytes,
  pages: [{ key: "p1", src: { kind: "orig", index: 0 }, width: 400, height: 600, srcRotation: 0, rotateDelta: 0 }],
  overlays: [edit],
  fills: [],
  blockBoxById: new Map([[source.id, { x: source.boxX, y: source.boxY, w: source.boxW, h: source.boxH }]]),
  embeddedBytesByBlock: new Map([[source.id, await fontBytesProvider("/fonts/edit-pdf/Carlito-Regular.ttf")]]),
  fontBytesProvider,
});
const exported = await openPdf(out);
const exportedPage = await exported.getPage(1);
const content = await exportedPage.getTextContent();
await exportedPage.getOperatorList();
const isDrawnWith = (text, fontName) => content.items.some(item =>
  item.str?.includes(text) && exportedPage.commonObjs.get(item.fontName)?.name.includes(fontName)
);
assert(isDrawnWith("Edited Hebrew", "Carlito"), "Supported characters must retain the document font");
assert(isDrawnWith("א", "Arimo"), "Only the missing character should use the matching fallback");
assert(isDrawnWith("ending", "Carlito"), "The document font must resume after the fallback");
await exported.destroy();
console.log("Editor font regressions passed, including mixed source styles and per-character export fallback.");
