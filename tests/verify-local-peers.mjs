import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const base = new URL(process.env.PDFKIT_TEST_URL || "http://127.0.0.1:3000");
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const sockets = new Map();
  let nextId = 0;
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname === "0.peerjs.com" && url.pathname.endsWith("/id")) {
      return route.fulfill({ status: 200, headers: {"access-control-allow-origin":"*"}, body:"local-" + ++nextId });
    }
    return url.origin === base.origin ? route.continue() : route.abort();
  });
  await context.routeWebSocket(/.*/, socket => {
    const url = new URL(socket.url());
    assert.equal(url.hostname, "0.peerjs.com");
    const id = url.searchParams.get("id");
    sockets.set(id, socket);
    socket.onClose(() => sockets.delete(id));
    socket.onMessage(raw => {
      const signal = JSON.parse(String(raw));
      if (process.env.PDFKIT_TRACE_PEERS) console.log("signal", id, signal.type, signal.dst, !!sockets.get(signal.dst));
      if (["OFFER","ANSWER","CANDIDATE"].includes(signal.type)) {
        sockets.get(signal.dst)?.send(JSON.stringify({ ...signal, src:id }));
      }
    });
    socket.send(JSON.stringify({type:"OPEN"}));
  });
  // A pair of local browsers needs only host ICE candidates. Preserve the native data channel.
  await context.addInitScript(() => {
    const Native = window.RTCPeerConnection;
    window.RTCPeerConnection = class extends Native {
      constructor(options) { super({ ...options, iceServers: [] }); }
    };
  });
  const host = await context.newPage();
  const guest = await context.newPage();
  context.setDefaultTimeout(45_000);
  if (process.env.PDFKIT_PEER_SCENARIO !== "whiteboard") {
    for (const page of [host, guest]) {
      await page.goto(new URL("/p2p-share",base).href);
      await page.getByRole("button",{name:/Switch to .* theme/}).waitFor();
    }

    const fixtures = [
      {name:"first.bin", mimeType:"application/octet-stream", buffer:Buffer.from(Array.from({length:35000},(_,i)=>i%251))},
      {name:"blank.txt", mimeType:"text/plain", buffer:Buffer.alloc(0)},
      {name:"last.txt", mimeType:"text/plain", buffer:Buffer.from("end of ordered batch")},
    ];
    await host.locator('input[type="file"]').setInputFiles(fixtures);
    await host.getByRole("button",{name:"Start Sending"}).click();
    const code = await host.locator("main code").innerText();
    await guest.getByRole("button",{name:"Receiver",exact:true}).click();
    await guest.getByLabel("Sender code").fill(code);
    await guest.getByRole("button",{name:"Connect & Receive"}).click();
    try { await guest.getByText("Received files:").waitFor(); }
    catch (error) { console.error("Transfer status", await host.getByRole("status").allTextContents(), await guest.getByRole("status").allTextContents()); throw error; }
    await host.getByRole("status").filter({hasText:"Receiver confirmed all files."}).waitFor();
    for (const file of fixtures) {
      const downloadEvent = guest.waitForEvent("download");
      await guest.getByRole("button",{name:file.name,exact:true}).click();
      const download = await downloadEvent;
      assert.equal(download.suggestedFilename(), file.name);
      assert.deepEqual(await readFile(await download.path()), file.buffer);
    }
    const received = guest.locator("main button").filter({hasText: /first\.bin|blank\.txt|last\.txt/});
    assert.deepEqual((await received.allTextContents()).map(name => name.trim()), fixtures.map(file => file.name));
    console.log("P2P: two Chromium tabs, real WebRTC, complete acknowledgement and three ordered downloads with exact bytes.");

  }
  for (const page of [host,guest]) {
    await page.goto(new URL("/whiteboard",base).href);
    await page.getByRole("button",{name:/Switch to .* theme/}).waitFor();
  }
  async function draw(page, y) {
    const canvas = page.locator("main canvas");
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + box.width * .2, box.y + box.height * y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .55, box.y + box.height * y,{steps:5});
    await page.mouse.up();
  }
  const hasStroke = y => {
    const canvas = document.querySelector("main canvas");
    const ctx = canvas.getContext("2d");
    const pixels = ctx.getImageData(Math.round(canvas.width * .3), Math.round(canvas.height * y)-5, 2, 11).data;
    return pixels.some((value,index) => index % 4 !== 3 && value < 80);
  };
  await host.getByRole("button",{name:"Host Room"}).click();
  const room = await host.locator("main code").innerText();
  assert.ok(await host.getByRole("button",{name:"Host Room"}).isDisabled());
  await draw(host,.35);
  await guest.getByLabel("Host code").fill(room);
  await guest.getByRole("button",{name:"Join",exact:true}).click();
  await guest.waitForFunction(hasStroke,.35);
  assert.ok(await guest.getByRole("button",{name:"Join",exact:true}).isDisabled());
  await draw(guest,.7);
  await host.waitForFunction(hasStroke,.7);
  const pngEvent = host.waitForEvent("download");
  await host.getByRole("button",{name:"Export PNG"}).click();
  const png = await readFile(await (await pngEvent).path());
  assert.equal(png.subarray(1,4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16),800);
  assert.equal(png.readUInt32BE(20),500);
  await guest.getByRole("button",{name:"Clear",exact:true}).click();
  await host.waitForFunction(() => {
    const ctx = document.querySelector("main canvas").getContext("2d");
    return ctx.getImageData(0,0,800,500).data.every(value => value === 255);
  });
  await guest.getByRole("button",{name:"Reset",exact:true}).click();
  await host.getByRole("status").filter({hasText:"Peer disconnected."}).waitFor();
  assert.ok(await host.getByRole("button",{name:"Host Room"}).isEnabled());
  console.log("Whiteboard: prior stroke replicated on join, guest stroke visible on host, 800 × 500 PNG export and shared clear passed.");
} finally {
  await browser.close();
}
