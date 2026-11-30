"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FilePenLine, Upload } from "lucide-react";
import { setActiveDocument } from "@/lib/active-document";
import styles from "./catalog.module.css";

export function HomeHero() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const opening = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function open(file?: File) {
    if (!file || opening.current) return;
    opening.current = true;
    setBusy(true);
    setError("");
    try {
      if (file.size > 50 * 1024 * 1024) throw new Error("Choose a PDF under 50 MB for the editor.");
      const prefix = await file.slice(0, 1024).text();
      if (!prefix.includes("%PDF-")) throw new Error("This file has no PDF header. Choose a PDF document.");
      setActiveDocument({ name: file.name, size: file.size, file, bytes: new Uint8Array(await file.arrayBuffer()), pageCount: 0 });
      router.push("/edit-pdf");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read the selected file.");
      opening.current = false;
      setBusy(false);
    }
  }

  return <section className={styles.hero}>
    <div>
      <h1>Every PDF tool you need. <span>Completely free.</span></h1>
      <p>Merge, edit, and convert documents right in your browser. Your core PDF tools work on your device, without an account or watermark.</p>
    </div>
    <div className={styles.editor} data-dragging={dragging}
      onDragOver={event => { event.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={event => { event.preventDefault(); setDragging(false); void open(event.dataTransfer.files[0]); }}>
      <FilePenLine size={24} aria-hidden="true" />
      <h2>Open in PDF editor</h2>
      <p>Drop a PDF here, up to 50 MB.</p>
      <button type="button" disabled={busy} className="primary-button" onClick={() => input.current?.click()}>
        <Upload size={16} />{busy ? "Opening…" : "Choose PDF"}
      </button>
      <input aria-label="Choose PDF" type="file" accept=".pdf,application/pdf" hidden ref={input} onChange={e => { void open(e.target.files?.[0]); e.target.value = ""; }} />
      {error && <p role="alert">{error}</p>}
    </div>
  </section>;
}
