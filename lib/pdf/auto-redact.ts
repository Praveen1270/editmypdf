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
        // Glyph widths vary within a text run. Cover the complete run, including rotated text.
        const angle = Math.atan2(tx[1], tx[0]);
        const h = Math.hypot(tx[2], tx[3]) || item.height || 12;
        const w = item.width || str.length * h;
        const c = Math.cos(angle), s = Math.sin(angle);
        const points = [[0, -h * 0.4], [w, -h * 0.4], [w, h * 1.1], [0, h * 1.1]];
        const xs = points.map(([x, y]) => tx[4] + c * x - s * y);
        const ys = points.map(([x, y]) => tx[5] + s * x + c * y);
        const rect = { page: p - 1, x: Math.min(...xs) - 1, y: Math.min(...ys) - 1,
          width: Math.max(...xs) - Math.min(...xs) + 2, height: Math.max(...ys) - Math.min(...ys) + 2 };

        const activePatterns = PATTERNS.filter((pat) => enabledCategories.has(pat.category));
        for (const pat of activePatterns) {
          pat.regex.lastIndex = 0;
          let m: RegExpExecArray | null;
          while ((m = pat.regex.exec(str)) !== null) {
            const val = m[0].trim();
            if (pat.validate && !pat.validate(val)) continue;
            matches.push({
              id: `pii-${++counter}`,
              category: pat.category,
              label: pat.label,
              value: val,
              page: p - 1,
              rect,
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
            matches.push({
              id: `pii-${++counter}`,
              category: "custom",
              label: "Custom Match",
              value: val,
              page: p - 1,
              rect,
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
