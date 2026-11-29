import { htmlToPdf } from "../pdf/html-to-pdf";
import { calcInvoice, InvoiceTotals, LineItem, validateGstin, stateName } from "./tax";

export interface SellerProfile {
  name: string;
  address: string;
  gstin: string;
  state: string;
  phone?: string;
  email?: string;
  bankName?: string;
  accountNo?: string;
  ifsc?: string;
  upi?: string;
  logoDataUrl?: string;
  terms?: string;
}

export interface BuyerInfo {
  name: string;
  address: string;
  gstin?: string;
  state: string;
  phone?: string;
}

export interface InvoiceData {
  id: string;
  number: string;
  date: string;
  seller: SellerProfile;
  buyer: BuyerInfo;
  items: LineItem[];
  notes?: string;
  reverseCharge?: boolean;
  shippingAddress?: string;
}

export interface GeneratedInvoice {
  bytes: Uint8Array;
  totals: InvoiceTotals;
  sameState: boolean;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
export async function generateInvoicePdf(inv: InvoiceData): Promise<GeneratedInvoice> {
  const supplierState = validateGstin(inv.seller.gstin).stateCode || inv.seller.state;
  const buyerState = validateGstin(inv.buyer.gstin || "").stateCode || inv.buyer.state;
  const sameState = supplierState === buyerState;
  const totals = calcInvoice(inv.items, supplierState, buyerState);
  const e = escapeHtml;
  const address = (value: string) => e(value).replace(/\r?\n/g, "<br>");
  const rows = inv.items.map(item => {
    const taxable = Math.max(0, item.qty * item.rate - (item.discount || 0));
    const total = taxable * (1 + item.gstRate / 100 + (item.cess || 0) / 100);
    return `<tr><td>${e(item.description)}</td><td>${e(item.hsn)}</td><td>${e(item.qty)}</td><td>${item.rate.toFixed(2)}</td><td>${taxable.toFixed(2)}</td><td>${item.gstRate}%${item.cess ? ` + ${item.cess}% cess` : ""}</td><td>${total.toFixed(2)}</td></tr>`;
  }).join("");
  const html = `<h1>TAX INVOICE</h1>
    <p><strong>${e(inv.seller.name)}</strong><br>${address(inv.seller.address)}<br>GSTIN: ${e(inv.seller.gstin)}<br>State: ${e(supplierState)} - ${e(stateName(supplierState))}</p>
    <p>Invoice: <strong>${e(inv.number)}</strong><br>Date: ${e(inv.date)}${inv.reverseCharge ? "<br>Reverse Charge: Yes" : ""}</p>
    <h3>Bill To</h3><p><strong>${e(inv.buyer.name)}</strong><br>${address(inv.buyer.address)}${inv.buyer.gstin ? `<br>GSTIN: ${e(inv.buyer.gstin)}` : ""}<br>State: ${e(buyerState)} - ${e(stateName(buyerState))}</p>
    ${inv.shippingAddress ? `<h3>Ship To</h3><p>${address(inv.shippingAddress)}</p>` : ""}
    <table><thead><tr><th>Description</th><th>HSN/SAC</th><th>Qty</th><th>Rate</th><th>Taxable</th><th>GST / Cess</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
    <p>Subtotal (Taxable): ${totals.subtotal.toFixed(2)}<br>CGST: ${totals.totalCgst.toFixed(2)}<br>SGST: ${totals.totalSgst.toFixed(2)}<br>IGST: ${totals.totalIgst.toFixed(2)}<br>Cess: ${totals.totalCess.toFixed(2)}<br>Round Off: ${totals.roundOff.toFixed(2)}</p>
    <h2>Grand Total: ${totals.grandTotal.toFixed(2)}</h2><p>Amount in words: ${e(totals.amountInWords)}</p>
    <h3>Tax Summary by Rate</h3><table><tr><th>Rate %</th><th>Taxable</th><th>CGST</th><th>SGST</th><th>IGST</th><th>Cess</th></tr>${totals.byRate.map(r => `<tr><td>${r.rate}</td><td>${r.taxable.toFixed(2)}</td><td>${r.cgst.toFixed(2)}</td><td>${r.sgst.toFixed(2)}</td><td>${r.igst.toFixed(2)}</td><td>${r.cess.toFixed(2)}</td></tr>`).join("")}</table>
    ${inv.seller.bankName ? `<h3>Bank Details</h3><p>Bank: ${e(inv.seller.bankName)}<br>A/C: ${e(inv.seller.accountNo)}<br>IFSC: ${e(inv.seller.ifsc)}<br>UPI: ${e(inv.seller.upi)}</p>` : ""}
    ${inv.seller.terms ? `<h3>Terms &amp; Conditions</h3><p>${address(inv.seller.terms)}</p>` : ""}
    ${inv.notes ? `<p>Notes: ${address(inv.notes)}</p>` : ""}<hr><p>Authorised Signatory</p>`;
  const bytes = await htmlToPdf(html, { fontSize: 9, margin: 40, title: `Invoice ${inv.number}` });
  return { bytes, totals, sameState };
}
