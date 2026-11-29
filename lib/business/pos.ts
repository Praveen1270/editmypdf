import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { uid } from "./storage";
import { createTextLayout } from "../pdf/text-layout";

export interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  gstRate: number;
  hsn: string;
  unit: string;
  stock: number;
  category: string;
}

export interface CartLine {
  product: Product;
  qty: number;
  discount: number; // per line amount
}

export interface Sale {
  id: string;
  number: string;
  date: string;
  lines: { name: string; sku: string; qty: number; rate: number; gstRate: number; discount: number }[];
  subtotal: number;
  tax: number;
  total: number;
  payment: string;
  paid: number;
  change: number;
}

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((s, l) => s + Math.max(0, l.product.price * l.qty - l.discount), 0);
}

export function cartTax(lines: CartLine[]): number {
  return lines.reduce((s, l) => {
    const taxable = Math.max(0, l.product.price * l.qty - l.discount);
    return s + taxable * (l.product.gstRate / 100);
  }, 0);
}

export function cartTotal(lines: CartLine[]): number {
  return Math.round((cartSubtotal(lines) + cartTax(lines)) * 100) / 100;
}

export async function generateReceiptPdf(sale: Sale, shopName: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const layout = await createTextLayout(doc, shopName + sale.lines.map(l => l.name).join(" ") + sale.number + sale.payment);
  const w = 226, h = 600, margin = 10;
  let page = doc.addPage([w, h]), y = h - margin;
  const line = (value: string, bold = false) => {
    for (const text of layout.wrap(value, w - margin * 2, 9, bold ? "bold" : "mono")) {
      if (y < margin + 12) { page = doc.addPage([w, h]); y = h - margin; }
      layout.draw(page, text, margin, y - 9, 9, bold ? "bold" : "mono"); y -= 12;
    }
  };
  line(shopName || "Shop", true); line("RECEIPT", true); line(sale.number); line(sale.date); line("-".repeat(30));
  for (const item of sale.lines) {
    line(item.name, true);
    const taxable = Math.max(0, item.qty * item.rate - item.discount);
    line(item.qty + " x " + item.rate.toFixed(2) + "   " + taxable.toFixed(2));
    if (item.discount) line("Discount: " + item.discount.toFixed(2));
    line("GST " + item.gstRate + "%: " + (taxable * item.gstRate / 100).toFixed(2));
  }
  line("-".repeat(30)); line("Subtotal: " + sale.subtotal.toFixed(2)); line("Tax: " + sale.tax.toFixed(2));
  line("TOTAL: " + sale.total.toFixed(2), true); line("Payment: " + sale.payment); line("Paid: " + sale.paid.toFixed(2)); line("Change: " + sale.change.toFixed(2)); line("Thank you!");
  return doc.save({ useObjectStreams: true });
}
