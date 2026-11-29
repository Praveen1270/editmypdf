// Leave room for the message envelope under the PeerJS 16,300-byte binary frame limit.
export const CHUNK_BYTES = 12 * 1024;
export const TRANSFER_LIMIT = 150 * 1024 * 1024;
const MAX_FILES = 100;

type Descriptor = { name: string; size: number };
type Message = Record<string, unknown>;
export type ReceivedFile = { name: string; blob: Blob };

function requireTransfer(condition: unknown, detail: string): asserts condition {
  if (!condition) throw new Error(detail);
}

function manifest(value: unknown): Descriptor[] {
  requireTransfer(Array.isArray(value) && value.length > 0 && value.length <= MAX_FILES, "Choose between 1 and 100 files.");
  let total = 0;
  return value.map(entry => {
    requireTransfer(entry && typeof entry.name === "string" && entry.name.trim() && entry.name.length <= 255, "Invalid file name in transfer.");
    requireTransfer(Number.isSafeInteger(entry.size) && entry.size >= 0, "Invalid file size in transfer.");
    total += entry.size;
    requireTransfer(total <= TRANSFER_LIMIT, "The transfer exceeds the 150 MB limit.");
    return { name: entry.name, size: entry.size };
  });
}

export async function* fileMessages(files: File[]) {
  const entries = manifest(files);
  yield { type: "meta", files: entries };
  for (const [index, file] of files.entries()) {
    const total = Math.ceil(file.size / CHUNK_BYTES);
    yield { type: "file-start", index, name: file.name, size: file.size, total };
    for (let sequence = 0; sequence < total; sequence++) {
      const offset = sequence * CHUNK_BYTES;
      const data = await file.slice(offset, offset + CHUNK_BYTES).arrayBuffer();
      yield { type: "chunk", index, sequence, data };
    }
    yield { type: "file-end", index };
  }
  yield { type: "done" };
}

export class TransferReceiver {
  private entries?: Descriptor[];
  private completed: ReceivedFile[] = [];
  private chunks?: ArrayBuffer[];
  private receivedBytes = 0;
  private expectedBytes = 0;
  private finished = false;

  get progress() {
    return this.finished ? 100 : this.expectedBytes ? Math.min(99, Math.floor(100 * this.receivedBytes / this.expectedBytes)) : 0;
  }

  receive(value: unknown): ReceivedFile[] | undefined {
    requireTransfer(!this.finished && value && typeof value === "object", "Unexpected transfer message.");
    const message = value as Message;
    if (message.type === "meta") {
      requireTransfer(!this.entries, "Duplicate transfer manifest.");
      this.entries = manifest(message.files);
      this.expectedBytes = this.entries.reduce((sum, file) => sum + file.size, 0);
      return;
    }
    requireTransfer(this.entries, "Missing transfer manifest.");
    const index = this.completed.length;
    if (message.type === "done") {
      requireTransfer(!this.chunks && index === this.entries.length, "The transfer ended before every file arrived.");
      this.finished = true;
      return this.completed;
    }
    requireTransfer(message.index === index && index < this.entries.length, "Received files out of order.");
    const entry = this.entries[index];
    const total = Math.ceil(entry.size / CHUNK_BYTES);
    if (message.type === "file-start") {
      requireTransfer(!this.chunks && message.name === entry.name && message.size === entry.size && message.total === total, "File header differs from the transfer manifest.");
      this.chunks = [];
      return;
    }
    requireTransfer(this.chunks, "Missing file header.");
    if (message.type === "chunk") {
      const sequence = this.chunks.length;
      const size = Math.min(CHUNK_BYTES, entry.size - sequence * CHUNK_BYTES);
      const data = message.data;
      requireTransfer(sequence < total && message.sequence === sequence && (data instanceof ArrayBuffer || data instanceof Uint8Array) && data.byteLength === size, "Missing, invalid or out-of-order file chunk.");
      this.chunks.push(data instanceof Uint8Array ? data.slice().buffer : data);
      this.receivedBytes += size;
      return;
    }
    requireTransfer(message.type === "file-end" && this.chunks.length === total, "File ended before all its data arrived.");
    // Download as an attachment regardless of the remote peer's MIME declaration.
    this.completed.push({ name: entry.name, blob: new Blob(this.chunks, { type: "application/octet-stream" }) });
    this.chunks = undefined;
  }
}
