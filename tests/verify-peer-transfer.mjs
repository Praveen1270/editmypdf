import assert from "node:assert/strict";
import { CHUNK_BYTES, fileMessages, TransferReceiver, TRANSFER_LIMIT } from "../lib/files/peer-transfer.ts";

const content = Uint8Array.from({ length: CHUNK_BYTES * 2 + 3 }, (_,i) => i % 251);
const inputs = [new File([content], "first.bin"), new File([], "empty"), new File(["third"], "last.txt")];
const messages = [];
for await (const message of fileMessages(inputs)) messages.push(message);
const view = new Uint8Array(CHUNK_BYTES + 4);
view.set(new Uint8Array(messages[2].data), 2);
messages[2].data = view.subarray(2, 2 + CHUNK_BYTES);
const receiver = new TransferReceiver();
const completed = messages.map(message => receiver.receive(message)).filter(Boolean);
assert.equal(completed.length, 1);
assert.deepEqual(completed[0].map(file => file.name), inputs.map(file => file.name));
for (const [index, file] of completed[0].entries()) {
  assert.deepEqual(await file.blob.arrayBuffer(), await inputs[index].arrayBuffer());
}
assert.equal(receiver.progress, 100);
assert.throws(() => receiver.receive({ type: "done" }));
const [meta,header,firstChunk,secondChunk] = messages;
function rejects(sequence) {
  const testReceiver = new TransferReceiver();
  assert.throws(() => sequence.forEach(message => testReceiver.receive(message)));
}
rejects([{type:"done"}]);
rejects([meta, {type:"done"}]);
rejects([meta, header, firstChunk, {type:"file-end",index:0}]);
rejects([meta, header, secondChunk]);
rejects([meta, header, firstChunk, firstChunk]);
rejects([meta, header, {...firstChunk,data:new ArrayBuffer(3)}]);
rejects([meta, {...header,index:1}]);
rejects([meta, {...header,total:900}]);
rejects([meta, header, {...firstChunk,index:1}]);
rejects([meta, meta]);
rejects([{type:"meta",files:[{name:"large",size:TRANSFER_LIMIT+1}]}]);
rejects([{type:"meta",files:[{name:"negative",size:-1}]}]);
rejects([{type:"meta",files:Array(101).fill({name:"small",size:1})}]);
console.log("Peer transfer passed: ordered multi-file reconstruction, empty file, exact bytes, progress, repeated completion and 13 invalid-sequence/resource-limit cases.");
