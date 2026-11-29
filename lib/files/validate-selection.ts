const mimeExtensions: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function validateSelection(files: File[], accept: string, multiple: boolean, maxBytes: number) {
  if (!multiple && files.length > 1) throw new Error("Choose one file at a time for this tool.");
  if (files.reduce((total, f) => total + f.size, 0) > maxBytes) {
    throw new Error(`The selection exceeds the local memory limit of ${Math.round(maxBytes / 1048576)} MB. Choose smaller files.`);
  }
  const tokens = accept.toLowerCase().split(",").map(token => token.trim()).filter(Boolean);
  for (const file of files) {
    if (!tokens.length || tokens.includes("*/*")) continue;
    if (!file.size) throw new Error(`“${file.name}” is empty.`);
    const ext = file.name.toLowerCase().split(".").pop() ?? "";
    const mime = file.type.toLowerCase();
    const matches = tokens.some(token => {
      if (token.startsWith(".")) return token === "." + ext;
      if (token.endsWith("/*")) return mime.startsWith(token.slice(0, -1));
      return mime === token || mimeExtensions[token] === ext || (token === "image/jpeg" && ext === "jpeg");
    });
    if (!matches) throw new Error(`“${file.name}” does not match the accepted format (${accept}).`);
    const format = mimeExtensions[mime] || ext;
    const binaryFormats = ["pdf", "png", "jpg", "jpeg", "webp", "docx", "pptx", "xlsx", "epub"];
    if (!binaryFormats.includes(format) && !binaryFormats.includes(ext)) continue;
    const header = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
    const text = String.fromCharCode(...header);
    const signatures: Record<string, () => boolean> = {
      pdf: () => /%PDF-\d\.\d/.test(text),
      png: () => text.startsWith("\x89PNG\r\n\x1a\n"),
      jpg: () => text.startsWith("\xff\xd8\xff"),
      jpeg: () => text.startsWith("\xff\xd8\xff"),
      webp: () => text.startsWith("RIFF") && text.slice(8, 12) === "WEBP",
    };
    const zipHeader = () => text.startsWith("PK\x03\x04");
    for (const type of ["docx", "xlsx", "pptx", "epub"]) signatures[type] = zipHeader;
    for (const expected of new Set([format, ext])) {
      if (signatures[expected] && !signatures[expected]()) {
        throw new Error(`“${file.name}” does not contain a valid ${expected.toUpperCase()} header. Choose the original file.`);
      }
    }
  }
}
