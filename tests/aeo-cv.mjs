import { sourceFontId } from "../lib/pdf/edit-pdf/font-matching";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import * as pdfjs from "pdfjs-dist";
import { extractPageBlocks } from "../lib/pdf/edit-pdf/text-extraction";
import { exportEditedPdf } from "../lib/pdf/edit-pdf/save";

const open = data => pdfjs.getDocument({
  data:data.slice(), fontExtraProperties:true,
  standardFontDataUrl:resolve("node_modules/pdfjs-dist/standard_fonts") + "/",
}).promise;
const bytes = new Uint8Array(readFileSync("public/examples/sample-cv.pdf"));
const doc = await open(bytes);
const {blocks,width,height,srcRotation} = await extractPageBlocks(pdfjs,doc,1);
const b = blocks.find(block => block.text.includes("Desginer"));
assert.ok(b);
const result = await exportEditedPdf({
  originalBytes:bytes,
  pages:[{key:"p0",src:{kind:"orig",index:0},rotateDelta:0,width,height,srcRotation}],
  overlays:[{id:"fix",kind:"edit",pageKey:"p0",blockId:b.id,
    text:b.text.replace("Desginer","Designer"),fontId:sourceFontId(b),
    fontSize:b.fontSize,colorHex:"#23334a",bold:b.bold,italic:b.italic,
    underline:false,align:"left",x:b.x,y:b.y,wrapW:b.boxW,
    rotation:b.rotation,lineHeight:b.lineHeight,bgHex:"#ffffff",
    saveFontId:b.matchedFontId,fallbackNotice:false}],
  fills:[],blockBoxById:new Map([[b.id,{x:b.boxX,y:b.boxY,w:b.boxW,h:b.boxH}]]),
  embeddedBytesByBlock:new Map(),
  fontBytesProvider:async p=>new Uint8Array(readFileSync("public/fonts/edit-pdf/"+basename(p))),
},()=>{});
const edited = await open(result);
const page = await edited.getPage(1);
const tc = await page.getTextContent();
const word = tc.items.find(item=>item.str.includes("Designer"));
assert.ok(word);
assert.equal(sourceFontId(b),"std-Helvetica");
assert.equal(tc.styles[word.fontName].fontFamily,"sans-serif");
const scan = await open(new Uint8Array(readFileSync("public/examples/sample-scan.pdf")));
assert.equal((await (await scan.getPage(1)).getTextContent()).items.length,0);
if (process.env.CV_PREVIEW) (await import("node:fs")).writeFileSync(process.env.CV_PREVIEW,result);
