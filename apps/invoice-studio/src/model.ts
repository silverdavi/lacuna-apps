// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
export type InvoiceStatus = 'Draft' | 'Sent' | 'Paid' | 'Overdue'
export type CurrencyCode = 'USD' | 'EUR' | 'GBP'

export interface Client {
  id: string
  name: string
  email: string
  address: string
  termsDays: number
}

export interface LineItem {
  id: string
  description: string
  qty: number
  unitPrice: number
}

export interface Invoice {
  id: string
  number: string
  clientId: string
  issueDate: string
  dueDate: string
  status: InvoiceStatus
  currency: CurrencyCode
  taxRate: number // percentage e.g. 8.5
  discountRate: number // percentage e.g. 5
  notes: string
  items: LineItem[]
}

export interface CatalogItem {
  id: string
  description: string
  unitPrice: number
}

export interface InvoiceWorkspace {
  businessName: string
  businessAddress: string
  clients: Client[]
  catalog: CatalogItem[]
  invoices: Invoice[]
}

export interface InvoiceTotals {
  subtotal: number
  discount: number
  tax: number
  total: number
}

export function computeInvoiceTotals(inv: Invoice): InvoiceTotals {
  const subtotal = inv.items.reduce(
    (sum, item) => sum + Math.max(0, item.qty) * Math.max(0, item.unitPrice),
    0,
  )
  const discount = subtotal * (Math.max(0, Math.min(100, inv.discountRate)) / 100)
  const taxable = Math.max(0, subtotal - discount)
  const tax = taxable * (Math.max(0, inv.taxRate) / 100)
  return {
    subtotal,
    discount,
    tax,
    total: taxable + tax,
  }
}

export function formatMoney(amount: number, currency: CurrencyCode = 'USD'): string {
  const sym = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$'
  const neg = amount < 0
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return neg ? `-${sym}${formatted}` : `${sym}${formatted}`
}

export function createSeedWorkspace(): InvoiceWorkspace {
  return {
    businessName: 'Alder & Finch Studio LLC',
    businessAddress: '44 Alder St, Suite 300, Portland, OR 97205',
    clients: [
      {
        id: 'CL1',
        name: 'Northgate Health Systems',
        email: 'ap@northgate.example',
        address: '1200 Harbor Way, Seattle, WA 98101',
        termsDays: 30,
      },
      {
        id: 'CL2',
        name: 'Bramble Logistics Co.',
        email: 'billing@bramble.example',
        address: '890 Freight Ave, Tacoma, WA 98402',
        termsDays: 15,
      },
      {
        id: 'CL3',
        name: 'Cedar & Loom Press',
        email: 'finance@cedarloom.example',
        address: '215 Maple St, Eugene, OR 97401',
        termsDays: 30,
      },
    ],
    catalog: [
      { id: 'CAT1', description: 'Architecture & Discovery Workshop', unitPrice: 1800 },
      { id: 'CAT2', description: 'Frontend Engineering (Day Rate)', unitPrice: 1200 },
      { id: 'CAT3', description: 'Design System & Accessibility Audit', unitPrice: 2400 },
      { id: 'CAT4', description: 'Monthly Advisory Retainer', unitPrice: 3500 },
    ],
    invoices: [
      {
        id: 'INV1',
        number: 'INV-2026-001',
        clientId: 'CL1',
        issueDate: '2026-10-15',
        dueDate: '2026-11-14',
        status: 'Paid',
        currency: 'USD',
        taxRate: 0,
        discountRate: 0,
        notes: 'Thank you for your business. Paid via ACH transfer.',
        items: [
          { id: 'L1', description: 'Design System & Accessibility Audit', qty: 1, unitPrice: 2400 },
          { id: 'L2', description: 'Frontend Engineering (Day Rate)', qty: 3, unitPrice: 1200 },
        ],
      },
      {
        id: 'INV2',
        number: 'INV-2026-002',
        clientId: 'CL2',
        issueDate: '2026-11-05',
        dueDate: '2026-11-20',
        status: 'Overdue',
        currency: 'USD',
        taxRate: 8,
        discountRate: 0,
        notes: 'Net 15 terms. Please remit via wire or ACH.',
        items: [
          { id: 'L3', description: 'Architecture & Discovery Workshop', qty: 2, unitPrice: 1800 },
        ],
      },
      {
        id: 'INV3',
        number: 'INV-2026-003',
        clientId: 'CL3',
        issueDate: '2026-11-22',
        dueDate: '2026-12-22',
        status: 'Sent',
        currency: 'USD',
        taxRate: 0,
        discountRate: 5,
        notes: '5% returning-client discount applied.',
        items: [
          { id: 'L4', description: 'Monthly Advisory Retainer', qty: 1, unitPrice: 3500 },
          { id: 'L5', description: 'Frontend Engineering (Day Rate)', qty: 2, unitPrice: 1200 },
        ],
      },
    ],
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function invoiceToPrintableHtml(
  ws: InvoiceWorkspace,
  inv: Invoice,
  client: Client | undefined,
): string {
  const totals = computeInvoiceTotals(inv)
  const rows = inv.items
    .map(
      (it) =>
        `<tr><td>${escapeHtml(it.description)}</td><td class="num">${it.qty}</td><td class="num">${escapeHtml(formatMoney(it.unitPrice, inv.currency))}</td><td class="num">${escapeHtml(formatMoney(it.qty * it.unitPrice, inv.currency))}</td></tr>`,
    )
    .join('')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(inv.number)}</title>
<style>
  body { font-family: Georgia, serif; margin: 3rem auto; max-width: 48rem; color: black; background: white; }
  header { display: flex; justify-content: space-between; border-bottom: 0.1rem solid black; padding-bottom: 1rem; margin-bottom: 2rem; }
  h1 { margin: 0; font-size: 2rem; }
  .mono { font-family: monospace; font-size: 0.85rem; }
  table { width: 100%; border-collapse: collapse; margin: 1.5rem 0; }
  th, td { border-bottom: 0.06rem solid gray; padding: 0.6rem 0.4rem; text-align: left; }
  .num { text-align: right; font-family: monospace; }
  .totals { margin-left: auto; width: 18rem; }
  .totals div { display: flex; justify-content: space-between; padding: 0.3rem 0; }
  .grand { font-weight: bold; font-size: 1.2rem; border-top: 0.1rem solid black; padding-top: 0.6rem; }
</style>
</head>
<body>
<header>
  <div>
    <h1>${escapeHtml(ws.businessName)}</h1>
    <div class="mono">${escapeHtml(ws.businessAddress)}</div>
  </div>
  <div class="mono" style="text-align:right">
    <div><strong>INVOICE ${escapeHtml(inv.number)}</strong></div>
    <div>Status: ${escapeHtml(inv.status)}</div>
    <div>Issued: ${escapeHtml(inv.issueDate)}</div>
    <div>Due: ${escapeHtml(inv.dueDate)}</div>
  </div>
</header>
<section>
  <div class="mono">BILL TO</div>
  <div><strong>${escapeHtml(client?.name ?? 'Unknown Client')}</strong></div>
  <div>${escapeHtml(client?.address ?? '')}</div>
  <div class="mono">${escapeHtml(client?.email ?? '')}</div>
</section>
<table>
  <thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Unit Price</th><th class="num">Amount</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
<div class="totals mono">
  <div><span>Subtotal</span><span>${escapeHtml(formatMoney(totals.subtotal, inv.currency))}</span></div>
  ${inv.discountRate > 0 ? `<div><span>Discount (${inv.discountRate}%)</span><span>-${escapeHtml(formatMoney(totals.discount, inv.currency))}</span></div>` : ''}
  ${inv.taxRate > 0 ? `<div><span>Tax (${inv.taxRate}%)</span><span>${escapeHtml(formatMoney(totals.tax, inv.currency))}</span></div>` : ''}
  <div class="grand"><span>Total</span><span>${escapeHtml(formatMoney(totals.total, inv.currency))}</span></div>
</div>
${inv.notes ? `<p style="margin-top:2rem">${escapeHtml(inv.notes)}</p>` : ''}
</body>
</html>`
}
