import { getPdfJs } from "./pdf-loader";
import { redactPdf, RedactRect, RedactResult } from "./redact";

export type PiiCategory = "aadhaar" | "pan" | "card" | "email" | "phone" | "custom";

export interface PiiMatch {
  id: string;
  category: PiiCategory;
  label: string;
  value: string;
  page: number; // 0-indexed
  rect: RedactRect;
}

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

const PATTERNS: { category: PiiCategory; label: string; regex: RegExp; validate?: (m: string) => boolean }[] = [
  {
    category: "aadhaar",
    label: "Aadhaar Number",
    regex: /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g,
  },
  {
    category: "pan",
    label: "PAN Card",
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
  },
  {
    category: "card",
    label: "Credit / Debit Card",
    regex: /\b(?:\d[\s-]?){13,19}\b/g,
    validate: (m) => {
      const d = m.replace(/\D/g, "");
      return d.length >= 13 && d.length <= 19 && passesLuhn(d);
    },
  },
  {
    category: "email",
    label: "Email Address",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    category: "phone",
    label: "Phone Number",
    regex: /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{5}[\s-]?\d{5}\b/g,
    validate: (m) => {
      const d = m.replace(/\D/g, "");
      return d.length >= 10 && d.length <= 13;
    },
  },
];

export async function scanPdfForPii(
  pdfBytes: Uint8Array,
  enabledCategories: Set<PiiCategory>,
  customPattern?: string
): Promise<PiiMatch[]> {
  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await task.promise;
  const matches: PiiMatch[] = [];
  let counter = 0;

  let customRegex: RegExp | null = null;
  if (customPattern && customPattern.trim() && enabledCategories.has("custom")) {
    try {
      customRegex = new RegExp(customPattern.trim(), "gi");
    } catch {
      const escaped = customPattern.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      customRegex = new RegExp(escaped, "gi");
    }
  }

  try {
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      for (const item of tc.items as any[]) {
        const str = String(item.str || "");
        if (!str.trim() || !item.transform) continue;

        const tx = item.transform;
        const x = tx[4];
        const y = tx[5];
        const h = Math.abs(item.height || tx[3] || 12);
        const totalW = Math.max(20, item.width || str.length * h * 0.55);

        const activePatterns = PATTERNS.filter((pat) => enabledCategories.has(pat.category));
        for (const pat of activePatterns) {
          pat.regex.lastIndex = 0;
          let m: RegExpExecArray | null;
          while ((m = pat.regex.exec(str)) !== null) {
            const val = m[0].trim();
            if (pat.validate && !pat.validate(val)) continue;
            const startRatio = str.length > 0 ? m.index / str.length : 0;
            const widthRatio = str.length > 0 ? Math.max(0.15, val.length / str.length) : 1;
            matches.push({
              id: `pii-${++counter}`,
              category: pat.category,
              label: pat.label,
              value: val,
              page: p - 1,
              rect: {
                page: p - 1,
                x: x + totalW * startRatio,
                y: y - h * 0.25,
                width: Math.max(16, totalW * widthRatio),
                height: h * 1.35,
              },
            });
          }
        }

        if (customRegex) {
          customRegex.lastIndex = 0;
          let m: RegExpExecArray | null;
          while ((m = customRegex.exec(str)) !== null) {
            if (!m[0].length) { customRegex.lastIndex++; continue; }
            const val = m[0].trim();
            if (!val) continue;
            const startRatio = str.length > 0 ? m.index / str.length : 0;
            const widthRatio = str.length > 0 ? Math.max(0.15, val.length / str.length) : 1;
            matches.push({
              id: `pii-${++counter}`,
              category: "custom",
              label: "Custom Match",
              value: val,
              page: p - 1,
              rect: {
                page: p - 1,
                x: x + totalW * startRatio,
                y: y - h * 0.25,
                width: Math.max(16, totalW * widthRatio),
                height: h * 1.35,
              },
            });
          }
        }
      }
    }
  } finally {
    await doc.destroy();
  }

  return matches;
}

export async function applyAutoRedactPii(
  pdfBytes: Uint8Array,
  selectedMatches: PiiMatch[],
  onProgress?: (current: number, total: number) => void
): Promise<RedactResult> {
  return redactPdf(
    pdfBytes,
    {
      rects: selectedMatches.map((m) => m.rect),
      mode: "safe",
    },
    onProgress
  );
}
