// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
import { createMockValue } from '@lacuna/host-mock'
import { createSeedWorkspace, type InvoiceWorkspace } from '../model'

function isValidWorkspace(v: unknown): v is InvoiceWorkspace {
  if (!v || typeof v !== 'object') return false
  const w = v as Partial<InvoiceWorkspace>
  return (
    typeof w.businessName === 'string' &&
    Array.isArray(w.clients) &&
    Array.isArray(w.invoices)
  )
}

export const invoiceStore = createMockValue<InvoiceWorkspace>({
  key: 'lacuna:invoice-studio:workspace:v1',
  fallback: createSeedWorkspace(),
  validate: isValidWorkspace,
})
