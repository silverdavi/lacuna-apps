// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import {
  Actions,
  AppShell,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormGrid,
  Kpi,
  KpiRow,
  List,
  Pills,
  PrimaryButton,
  Rail,
  Row,
  Select,
  Table,
  TextInput,
} from '@lacuna/ui'
import { toCsv } from '@lacuna/csv-parse'
import { openFile, saveJSON, saveText } from '@lacuna/file-save-open'
import {
  computeInvoiceTotals,
  formatMoney,
  invoiceToPrintableHtml,
  type Client,
  type CurrencyCode,
  type Invoice,
  type InvoiceStatus,
  type InvoiceWorkspace,
  type LineItem,
} from './model'
import { invoiceStore } from './host'

type ViewTab = 'Editor' | 'Preview' | 'Clients'
const VIEW_TABS: ViewTab[] = ['Editor', 'Preview', 'Clients']
const STATUS_FILTERS = ['All', 'Draft', 'Sent', 'Paid', 'Overdue']
const STATUS_OPTIONS: InvoiceStatus[] = ['Draft', 'Sent', 'Paid', 'Overdue']
const CURRENCY_OPTIONS: { value: CurrencyCode; label: string }[] = [
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
  { value: 'GBP', label: 'GBP (£)' },
]

export function App() {
  const [ws, setWs] = useState<InvoiceWorkspace>(() => invoiceStore.get())
  const [view, setView] = useState<ViewTab>('Editor')
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [selectedId, setSelectedId] = useState<string | null>(ws.invoices[0]?.id ?? null)
  const [catalogPick, setCatalogPick] = useState<string>(ws.catalog[0]?.id ?? '')
  const [notice, setNotice] = useState<string>('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // New client form
  const [clientName, setClientName] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [clientAddress, setClientAddress] = useState('')
  const [clientError, setClientError] = useState<string | null>(null)

  const jsonInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    invoiceStore.set(ws)
  }, [ws])

  const clientById = useMemo(() => new Map(ws.clients.map((c) => [c.id, c])), [ws.clients])
  const selectedInvoice =
    ws.invoices.find((i) => i.id === selectedId) ?? ws.invoices[0] ?? null
  const selectedClient = selectedInvoice ? clientById.get(selectedInvoice.clientId) : undefined

  const filteredInvoices = useMemo(() => {
    if (statusFilter === 'All') return ws.invoices
    return ws.invoices.filter((i) => i.status === statusFilter)
  }, [ws.invoices, statusFilter])

  const summary = useMemo(() => {
    let billed = 0
    let collected = 0
    let outstanding = 0
    let overdueCount = 0
    for (const inv of ws.invoices) {
      const t = computeInvoiceTotals(inv).total
      billed += t
      if (inv.status === 'Paid') collected += t
      else if (inv.status === 'Sent' || inv.status === 'Overdue') outstanding += t
      if (inv.status === 'Overdue') overdueCount++
    }
    return { billed, collected, outstanding, overdueCount }
  }, [ws.invoices])

  function updateInvoice(id: string, patch: Partial<Invoice>) {
    setWs((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }))
  }

  function updateLineItem(invId: string, itemId: string, patch: Partial<LineItem>) {
    const inv = ws.invoices.find((i) => i.id === invId)
    if (!inv) return
    updateInvoice(invId, {
      items: inv.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    })
  }

  function addLineItem(invId: string, description = 'Consulting Services', unitPrice = 1000) {
    const inv = ws.invoices.find((i) => i.id === invId)
    if (!inv) return
    const item: LineItem = {
      id: `L${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      description,
      qty: 1,
      unitPrice,
    }
    updateInvoice(invId, { items: [...inv.items, item] })
    setNotice('Added line item')
  }

  function removeLineItem(invId: string, itemId: string) {
    const inv = ws.invoices.find((i) => i.id === invId)
    if (!inv) return
    updateInvoice(invId, { items: inv.items.filter((it) => it.id !== itemId) })
    setNotice('Removed line item')
  }

  function handleCreateInvoice() {
    const num = ws.invoices.length + 1
    const padded = String(num).padStart(3, '0')
    const id = `INV${Date.now()}`
    const inv: Invoice = {
      id,
      number: `INV-2026-${padded}`,
      clientId: ws.clients[0]?.id ?? '',
      issueDate: '2026-11-28',
      dueDate: '2026-12-28',
      status: 'Draft',
      currency: 'USD',
      taxRate: 0,
      discountRate: 0,
      notes: 'Net 30 payment terms.',
      items: [{ id: `L${Date.now()}`, description: 'Project Milestone', qty: 1, unitPrice: 1500 }],
    }
    setWs((prev) => ({ ...prev, invoices: [inv, ...prev.invoices] }))
    setSelectedId(id)
    setView('Editor')
    setNotice(`Created ${inv.number}`)
  }

  function handleDeleteInvoice(id: string) {
    const remaining = ws.invoices.filter((i) => i.id !== id)
    setWs((prev) => ({ ...prev, invoices: remaining }))
    setSelectedId(remaining[0]?.id ?? null)
    setNotice('Deleted invoice')
  }

  function handleAddClient() {
    const name = clientName.trim()
    if (!name) {
      setClientError('Enter a client name')
      return
    }
    setClientError(null)
    const client: Client = {
      id: `CL${Date.now()}`,
      name,
      email: clientEmail.trim() || 'billing@example.com',
      address: clientAddress.trim() || 'Address on file',
      termsDays: 30,
    }
    setWs((prev) => ({ ...prev, clients: [...prev.clients, client] }))
    setClientName('')
    setClientEmail('')
    setClientAddress('')
    setNotice(`Added client ${name}`)
  }

  function handleExportHtml() {
    if (!selectedInvoice) return
    const html = invoiceToPrintableHtml(ws, selectedInvoice, selectedClient)
    saveText(html, {
      filename: `${selectedInvoice.number.toLowerCase()}.html`,
      mimeType: 'text/html;charset=utf-8',
    })
    setNotice(`Exported ${selectedInvoice.number.toLowerCase()}.html`)
  }

  function handleExportCsv() {
    const header = ['Number', 'Client', 'Status', 'Issue Date', 'Due Date', 'Currency', 'Subtotal', 'Tax', 'Total']
    const rows = ws.invoices.map((inv) => {
      const t = computeInvoiceTotals(inv)
      return [
        inv.number,
        clientById.get(inv.clientId)?.name ?? '',
        inv.status,
        inv.issueDate,
        inv.dueDate,
        inv.currency,
        t.subtotal.toFixed(2),
        t.tax.toFixed(2),
        t.total.toFixed(2),
      ]
    })
    saveText(toCsv([header, ...rows]), {
      filename: 'invoices-ledger.csv',
      mimeType: 'text/csv;charset=utf-8',
    })
    setNotice('Exported invoices-ledger.csv')
  }

  function handleExportJson() {
    saveJSON(ws, { filename: 'invoice-studio.json' })
    setNotice('Exported invoice-studio.json')
  }

  async function handleImportJson(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const res = await openFile(file, 'json')
    if (!res.ok) {
      setErrorMsg(`Could not import JSON: ${res.error}`)
      return
    }
    const data = res.data as Partial<InvoiceWorkspace>
    if (!data || !Array.isArray(data.invoices) || !Array.isArray(data.clients)) {
      setErrorMsg('File is not a valid Invoice Studio JSON backup.')
      return
    }
    setWs({
      businessName: typeof data.businessName === 'string' ? data.businessName : ws.businessName,
      businessAddress: typeof data.businessAddress === 'string' ? data.businessAddress : ws.businessAddress,
      clients: data.clients,
      catalog: Array.isArray(data.catalog) ? data.catalog : ws.catalog,
      invoices: data.invoices,
    })
    setSelectedId(data.invoices[0]?.id ?? null)
    setErrorMsg(null)
    setNotice(`Loaded ${data.invoices.length} invoices`)
  }

  const totals = selectedInvoice ? computeInvoiceTotals(selectedInvoice) : null
  const statusText = [
    notice,
    `${ws.invoices.length} invoices`,
    `Outstanding ${formatMoney(summary.outstanding)}`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <AppShell
      name="Invoice Studio"
      icon="invoice"
      hue="green"
      category="Business"
      meta={`${ws.invoices.length} invoices · ${ws.clients.length} clients`}
      status={statusText}
      actions={
        <Actions>
          <Button kind="secondary" onClick={handleExportHtml} disabled={!selectedInvoice}>
            Export HTML
          </Button>
          <Button kind="secondary" onClick={handleExportCsv}>Export CSV</Button>
          <Button kind="secondary" onClick={handleExportJson}>Export JSON</Button>
          <PrimaryButton onClick={handleCreateInvoice}>New invoice</PrimaryButton>
        </Actions>
      }
      side={
        <>
          <Rail title="Invoices">
            <div className="inv-rail-stack">
              <Select
                label="Filter status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_FILTERS}
              />
              <List label="Invoice list">
                {filteredInvoices.map((inv) => {
                  const t = computeInvoiceTotals(inv).total
                  const active = inv.id === selectedInvoice?.id
                  return (
                    <Row
                      key={inv.id}
                      title={inv.number}
                      value={active ? `Active · ${formatMoney(t, inv.currency)}` : `${inv.status} · ${formatMoney(t, inv.currency)}`}
                      onClick={() => setSelectedId(inv.id)}
                    />
                  )
                })}
              </List>
            </div>
          </Rail>

          <Rail title="Business Profile">
            <div className="inv-rail-stack">
              <TextInput
                label="Business name"
                value={ws.businessName}
                onChange={(v) => setWs((p) => ({ ...p, businessName: v }))}
              />
              <TextInput
                label="Business address"
                value={ws.businessAddress}
                onChange={(v) => setWs((p) => ({ ...p, businessAddress: v }))}
              />
              <Button kind="ghost" onClick={() => jsonInputRef.current?.click()}>Import JSON</Button>
              <input
                ref={jsonInputRef}
                type="file"
                accept=".json,application/json"
                aria-label="Import invoice backup JSON"
                className="inv-file-hidden"
                onChange={handleImportJson}
              />
            </div>
          </Rail>
        </>
      }
    >
      {errorMsg && <ErrorState title="Invoice error" detail={errorMsg} />}

      <Card mono="Receivables" title="Billing Summary">
        <KpiRow>
          <Kpi value={formatMoney(summary.billed)} label="Total Billed" accent />
          <Kpi value={formatMoney(summary.collected)} label="Collected" />
          <Kpi value={formatMoney(summary.outstanding)} label="Outstanding" />
          <Kpi value={String(summary.overdueCount)} label="Overdue" />
        </KpiRow>
      </Card>

      <Card mono="Workspace" title={selectedInvoice ? selectedInvoice.number : 'Invoices'}>
        <div className="inv-bar">
          <Pills items={VIEW_TABS} active={view} onSelect={(v) => setView(v as ViewTab)} />
          {selectedInvoice && (
            <Actions>
              {selectedInvoice.status !== 'Sent' && selectedInvoice.status !== 'Paid' && (
                <Button
                  kind="secondary"
                  onClick={() => {
                    updateInvoice(selectedInvoice.id, { status: 'Sent' })
                    setNotice(`Marked ${selectedInvoice.number} Sent`)
                  }}
                >
                  Mark sent
                </Button>
              )}
              {selectedInvoice.status !== 'Paid' && (
                <Button
                  kind="secondary"
                  onClick={() => {
                    updateInvoice(selectedInvoice.id, { status: 'Paid' })
                    setNotice(`Marked ${selectedInvoice.number} Paid`)
                  }}
                >
                  Mark paid
                </Button>
              )}
              <Button kind="danger" onClick={() => handleDeleteInvoice(selectedInvoice.id)}>
                Delete
              </Button>
            </Actions>
          )}
        </div>

        {view === 'Editor' && (
          selectedInvoice && totals ? (
            <div className="inv-rail-stack">
              <FormGrid>
                <TextInput
                  label="Invoice number"
                  value={selectedInvoice.number}
                  onChange={(v) => updateInvoice(selectedInvoice.id, { number: v })}
                />
                <Select
                  label="Client"
                  value={selectedInvoice.clientId}
                  onChange={(v) => updateInvoice(selectedInvoice.id, { clientId: v })}
                  options={ws.clients.map((c) => ({ value: c.id, label: c.name }))}
                />
                <Select
                  label="Status"
                  value={selectedInvoice.status}
                  onChange={(v) => updateInvoice(selectedInvoice.id, { status: v as InvoiceStatus })}
                  options={STATUS_OPTIONS}
                />
                <Select
                  label="Currency"
                  value={selectedInvoice.currency}
                  onChange={(v) => updateInvoice(selectedInvoice.id, { currency: v as CurrencyCode })}
                  options={CURRENCY_OPTIONS}
                />
                <TextInput
                  label="Issue date"
                  type="date"
                  value={selectedInvoice.issueDate}
                  onChange={(v) => updateInvoice(selectedInvoice.id, { issueDate: v })}
                />
                <TextInput
                  label="Due date"
                  type="date"
                  value={selectedInvoice.dueDate}
                  onChange={(v) => updateInvoice(selectedInvoice.id, { dueDate: v })}
                />
                <TextInput
                  label="Tax rate (%)"
                  inputMode="decimal"
                  value={String(selectedInvoice.taxRate)}
                  onChange={(v) => {
                    const n = Number(v)
                    if (!Number.isNaN(n) && n >= 0 && n <= 100) {
                      updateInvoice(selectedInvoice.id, { taxRate: n })
                    }
                  }}
                />
                <TextInput
                  label="Discount (%)"
                  inputMode="decimal"
                  value={String(selectedInvoice.discountRate)}
                  onChange={(v) => {
                    const n = Number(v)
                    if (!Number.isNaN(n) && n >= 0 && n <= 100) {
                      updateInvoice(selectedInvoice.id, { discountRate: n })
                    }
                  }}
                />
              </FormGrid>

              {selectedInvoice.items.map((item, idx) => (
                <div key={item.id} className="inv-item-row">
                  <TextInput
                    label={`Item ${idx + 1} description`}
                    value={item.description}
                    onChange={(v) => updateLineItem(selectedInvoice.id, item.id, { description: v })}
                  />
                  <TextInput
                    label={`Item ${idx + 1} qty`}
                    inputMode="decimal"
                    value={String(item.qty)}
                    onChange={(v) => {
                      const n = Number(v)
                      if (!Number.isNaN(n) && n >= 0) {
                        updateLineItem(selectedInvoice.id, item.id, { qty: n })
                      }
                    }}
                  />
                  <TextInput
                    label={`Item ${idx + 1} unit price`}
                    inputMode="decimal"
                    value={String(item.unitPrice)}
                    onChange={(v) => {
                      const n = Number(v)
                      if (!Number.isNaN(n) && n >= 0) {
                        updateLineItem(selectedInvoice.id, item.id, { unitPrice: n })
                      }
                    }}
                  />
                  <div className="inv-line-amt">
                    {formatMoney(item.qty * item.unitPrice, selectedInvoice.currency)}
                  </div>
                  <Button
                    kind="ghost"
                    onClick={() => removeLineItem(selectedInvoice.id, item.id)}
                    ariaLabel={`Remove item ${idx + 1}`}
                  >
                    Remove
                  </Button>
                </div>
              ))}

              <div className="inv-bar">
                <Actions>
                  <Button kind="secondary" onClick={() => addLineItem(selectedInvoice.id)}>
                    Add line item
                  </Button>
                  <Select
                    label="Catalog service"
                    value={catalogPick}
                    onChange={setCatalogPick}
                    options={ws.catalog.map((c) => ({
                      value: c.id,
                      label: `${c.description} (${formatMoney(c.unitPrice)})`,
                    }))}
                  />
                  <Button
                    kind="secondary"
                    onClick={() => {
                      const svc = ws.catalog.find((c) => c.id === catalogPick)
                      if (svc) addLineItem(selectedInvoice.id, svc.description, svc.unitPrice)
                    }}
                  >
                    Insert service
                  </Button>
                </Actions>
              </div>

              <div className="inv-totals-box" data-testid="invoice-totals">
                <div className="inv-total-line">
                  <span>Subtotal</span>
                  <span>{formatMoney(totals.subtotal, selectedInvoice.currency)}</span>
                </div>
                {selectedInvoice.discountRate > 0 && (
                  <div className="inv-total-line">
                    <span>Discount ({selectedInvoice.discountRate}%)</span>
                    <span>-{formatMoney(totals.discount, selectedInvoice.currency)}</span>
                  </div>
                )}
                {selectedInvoice.taxRate > 0 && (
                  <div className="inv-total-line">
                    <span>Tax ({selectedInvoice.taxRate}%)</span>
                    <span>{formatMoney(totals.tax, selectedInvoice.currency)}</span>
                  </div>
                )}
                <div className="inv-total-line grand">
                  <span>Total</span>
                  <span>{formatMoney(totals.total, selectedInvoice.currency)}</span>
                </div>
              </div>

              <TextInput
                label="Payment notes & terms"
                rows={2}
                value={selectedInvoice.notes}
                onChange={(v) => updateInvoice(selectedInvoice.id, { notes: v })}
              />
            </div>
          ) : (
            <EmptyState
              mono="No invoices"
              title="Create your first invoice"
              detail="Add an itemized invoice to start tracking receivables."
              actionLabel="New invoice"
              onAction={handleCreateInvoice}
            />
          )
        )}

        {view === 'Preview' && selectedInvoice && totals && (
          <div className="inv-preview-sheet" data-testid="invoice-preview">
            <div className="inv-preview-head">
              <div>
                <h3 className="inv-preview-title">{ws.businessName}</h3>
                <div className="inv-preview-mono">{ws.businessAddress}</div>
              </div>
              <div className="inv-preview-mono">
                <div><strong>INVOICE {selectedInvoice.number}</strong></div>
                <div>Status: {selectedInvoice.status}</div>
                <div>Issued: {selectedInvoice.issueDate} · Due: {selectedInvoice.dueDate}</div>
              </div>
            </div>

            <div>
              <div className="inv-preview-mono">BILL TO</div>
              <div><strong>{selectedClient?.name ?? 'Unknown Client'}</strong></div>
              <div>{selectedClient?.address}</div>
              <div className="inv-preview-mono">{selectedClient?.email}</div>
            </div>

            <Table
              label="Invoice line items"
              columns={[
                { key: 'desc', label: 'Description' },
                { key: 'qty', label: 'Qty', num: true },
                { key: 'price', label: 'Unit Price', num: true },
                { key: 'amount', label: 'Amount', num: true },
              ]}
              rows={selectedInvoice.items.map((it) => ({
                cells: {
                  desc: it.description,
                  qty: String(it.qty),
                  price: formatMoney(it.unitPrice, selectedInvoice.currency),
                  amount: formatMoney(it.qty * it.unitPrice, selectedInvoice.currency),
                },
              }))}
              empty="No line items."
            />

            <div className="inv-totals-box">
              <div className="inv-total-line">
                <span>Subtotal</span>
                <span>{formatMoney(totals.subtotal, selectedInvoice.currency)}</span>
              </div>
              {selectedInvoice.discountRate > 0 && (
                <div className="inv-total-line">
                  <span>Discount</span>
                  <span>-{formatMoney(totals.discount, selectedInvoice.currency)}</span>
                </div>
              )}
              {selectedInvoice.taxRate > 0 && (
                <div className="inv-total-line">
                  <span>Tax</span>
                  <span>{formatMoney(totals.tax, selectedInvoice.currency)}</span>
                </div>
              )}
              <div className="inv-total-line grand">
                <span>Total Due</span>
                <span>{formatMoney(totals.total, selectedInvoice.currency)}</span>
              </div>
            </div>

            {selectedInvoice.notes && <p>{selectedInvoice.notes}</p>}
          </div>
        )}

        {view === 'Clients' && (
          <div className="inv-rail-stack">
            <Table
              label="Client directory"
              columns={[
                { key: 'name', label: 'Client' },
                { key: 'email', label: 'Email' },
                { key: 'address', label: 'Address' },
                { key: 'billed', label: 'Total Billed', num: true },
              ]}
              rows={ws.clients.map((c) => {
                const sum = ws.invoices
                  .filter((i) => i.clientId === c.id)
                  .reduce((acc, i) => acc + computeInvoiceTotals(i).total, 0)
                return {
                  cells: {
                    name: c.name,
                    email: c.email,
                    address: c.address,
                    billed: formatMoney(sum),
                  },
                }
              })}
              empty="No clients yet."
            />

            <FormGrid>
              <TextInput
                label="New client name"
                placeholder="e.g. Summit Robotics"
                value={clientName}
                onChange={setClientName}
                error={clientError}
              />
              <TextInput
                label="Client email"
                placeholder="ap@summit.example"
                value={clientEmail}
                onChange={setClientEmail}
              />
              <TextInput
                label="Client address"
                placeholder="100 Main St, Portland, OR"
                value={clientAddress}
                onChange={setClientAddress}
              />
            </FormGrid>
            <Actions>
              <Button kind="secondary" onClick={handleAddClient}>Add client</Button>
            </Actions>
          </div>
        )}
      </Card>
    </AppShell>
  )
}
