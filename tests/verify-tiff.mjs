import assert from "node:assert/strict";
import { encodeMultiPageTiff, pdfToTiff } from "../lib/pdf/to-tiff.ts";

// Odd-sized RGB and monochrome strips exposed unaligned subsequent directories.
const pages = [
  { width: 1, height: 1, samplesPerPixel: 3, bitsPerSample: [8,8,8], photometric: 2, pixels: new Uint8Array([12,34,56]) },
  { width: 9, height: 1, samplesPerPixel: 1, bitsPerSample: [1], photometric: 1, pixels: new Uint8Array([255,128]) },
  { width: 1, height: 1, samplesPerPixel: 1, bitsPerSample: [8], photometric: 1, pixels: new Uint8Array([99]) },
];
const output = encodeMultiPageTiff(pages, 300);
const view = new DataView(output.buffer);
assert.equal(view.getUint16(2,true),42);
let directory = view.getUint32(4,true);
for (const page of pages) {
  assert.equal(directory % 2,0,"IFD must be word aligned");
  const count = view.getUint16(directory,true);
  const tags = new Map();
  for(let i=0;i<count;i++) {
    const p=directory+2+i*12;
    tags.set(view.getUint16(p,true), {type:view.getUint16(p+2,true), count:view.getUint32(p+4,true), value:view.getUint32(p+8,true)});
  }
  assert.equal(tags.get(256).value,page.width);
  assert.equal(tags.get(257).value,page.height);
  assert.equal(tags.get(296).value,2,"Resolution unit must be inches");
  assert.equal(view.getUint32(tags.get(282).value,true),300);
  assert.equal(view.getUint32(tags.get(282).value+4,true),1);
  assert.deepEqual(output.slice(tags.get(273).value,tags.get(273).value+tags.get(279).value),page.pixels);
  directory=view.getUint32(directory+2+count*12,true);
}
assert.equal(directory,0,"Final IFD must terminate the chain");
assert.throws(()=>encodeMultiPageTiff([],150),/At least one/);
for(const dpi of [0,-1,NaN,Infinity,1.5,1201]) {
  assert.throws(()=>encodeMultiPageTiff(pages,dpi),/resolution/);
  await assert.rejects(()=>pdfToTiff(new Uint8Array(),{dpi}),/resolution/);
}
await assert.rejects(()=>pdfToTiff(new Uint8Array(),{colorMode:"invalid"}),/color mode/);
console.log("TIFF structure, pixel preservation, multi-page alignment and option checks passed.");
