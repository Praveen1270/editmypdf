import { PDFDocument, degrees } from "pdf-lib";

export interface PageRotationMap {
  [pageIndex: number]: number; // additional degrees (0, 90, 180, 270)
}

export async function rotatePdf(
  pdfBytes: Uint8Array,
  rotations: PageRotationMap
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
  const totalPages = doc.getPageCount();

  for (let i = 0; i < totalPages; i++) {
    const additionalAngle = rotations[i] || 0;
    if (additionalAngle !== 0) {
      const page = doc.getPage(i);
      const currentAngle = page.getRotation().angle;
      if (!Number.isFinite(additionalAngle) || additionalAngle % 90 !== 0) throw new Error("Page rotation must be a multiple of 90 degrees.");
      const newAngle = ((currentAngle + additionalAngle) % 360 + 360) % 360;
      page.setRotation(degrees(newAngle));
    }
  }

  return await doc.save();
}
