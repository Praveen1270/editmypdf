const assert = require("node:assert/strict");
const loaderPath = require.resolve("../lib/pdf/pdf-loader.ts");
const tesseract = require("tesseract.js");
const actualLoader = require(loaderPath);

async function run() {
  const controller = new AbortController();
  let terminated = 0;
  let destroyed = 0;
  let cancelledJob = true;
  const fakePage = {
    getViewport: () => ({ width: 2, height: 2 }),
    render: () => ({ promise: Promise.resolve() }),
    cleanup() {},
  };
  const canvas = {
    width: 0, height: 0,
    getContext: () => ({
      fillRect() {}, getImageData: () => ({ data: new Uint8ClampedArray(16) }), putImageData() {},
    }),
  };
  const originalCreate = tesseract.createWorker;
  try {
    require.cache[loaderPath].exports = {
      ...actualLoader,
      getPdfJs: async () => ({
        getDocument: () => ({
          promise: Promise.resolve({ numPages: 1, getPage: async () => fakePage }),
          destroy: async () => { destroyed++; },
        }),
      }),
    };
    global.document = { createElement: () => canvas };
    tesseract.createWorker = async () => ({
      recognize() {
        if (cancelledJob) {
          queueMicrotask(() => controller.abort());
          return new Promise(() => {});
        }
        return Promise.resolve({ data: { text: "fixture" } });
      },
      terminate: async () => { terminated++; },
    });
    const { ocrPdf } = require("../lib/pdf/ocr.ts");
    await assert.rejects(ocrPdf(new Uint8Array(), { mode: "text", signal: controller.signal }), { name: "AbortError" });
    assert.equal(terminated, 1);
    assert.equal(destroyed, 1);
    assert.equal(canvas.width, 0);
    cancelledJob = false;
    const result = await ocrPdf(new Uint8Array(), { mode: "text" });
    assert.match(result.text, /fixture/);
    assert.equal(terminated, 2);
    assert.equal(destroyed, 2);
    console.log("OCR cancellation during pending recognition, resource cleanup and retry passed (worker doubles).");
  } finally {
    tesseract.createWorker = originalCreate;
    require.cache[loaderPath].exports = actualLoader;
    delete global.document;
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
