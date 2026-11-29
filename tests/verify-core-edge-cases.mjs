import assert from "node:assert/strict";
import { PDFDocument, degrees } from "pdf-lib";
import { cropPdf } from "../lib/pdf/crop.ts";
import { exportSplitSectionsZip, splitPdfBySize, splitPdfInHalf } from "../lib/pdf/split-advanced.ts";

const source = await PDFDocument.create();
const page = source.addPage([600, 800]);
page.drawText("Visible page content", { x: 100, y: 400 });
page.setCropBox(50, 100, 400, 600);
const bytes = await source.save();
const margins = { left: 10, right: 20, top: 30, bottom: 40 };
for (const [angle, expected] of [
  [0, { x: 60, y: 140, width: 370, height: 530 }],
  [90, { x: 80, y: 120, width: 330, height: 570 }],
  [180, { x: 70, y: 130, width: 370, height: 530 }],
  [270, { x: 90, y: 110, width: 330, height: 570 }],
]) {
  page.setRotation(degrees(angle));
  const result = await PDFDocument.load(await cropPdf(await source.save(), { margins }));
  assert.deepEqual(result.getPage(0).getCropBox(), expected, `Crop follows displayed margins at ${angle} degrees`);
}
for (const invalid of [-1, NaN, Infinity]) {
  await assert.rejects(() => cropPdf(bytes, { margins: { ...margins, top: invalid } }), /finite, non-negative/);
}

for (const [mode, expected] of [
  ["slice-vertical", [{ x: 50, y: 100, width: 200, height: 600 }, { x: 250, y: 100, width: 200, height: 600 }]],
  ["slice-horizontal", [{ x: 50, y: 400, width: 400, height: 300 }, { x: 50, y: 100, width: 400, height: 300 }]],
]) {
  const result = await splitPdfInHalf(bytes, mode, "spread.pdf");
  const halves = await PDFDocument.load(result.bytes);
  assert.equal(halves.getPageCount(), 2);
  assert.deepEqual(halves.getPages().map((half) => half.getCropBox()), expected, `${mode} keeps two different halves`);
}
await assert.rejects(() => splitPdfBySize(bytes, NaN, "sample.pdf"), /at least 50 KB/);
page.setRotation(degrees(90));
const rotatedSlice = await splitPdfInHalf(await source.save(), "slice-vertical", "rotated.pdf");
const rotatedHalves = await PDFDocument.load(rotatedSlice.bytes);
assert.deepEqual(rotatedHalves.getPages().map((half) => half.getCropBox()), [
  { x: 50, y: 100, width: 400, height: 300 },
  { x: 50, y: 400, width: 400, height: 300 },
], "Rotated spread splits from displayed left to right");
await assert.rejects(() => exportSplitSectionsZip(bytes, [{ title: "Bad", startPage: 0, endPage: 1 }], "sample.pdf"), /Invalid page range/);
console.log("Core edge cases passed: crop offsets/rotations/validation, independent slices, invalid split inputs.");
