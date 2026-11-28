import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('[A1] Loads seeded invoices with live Billing Summary KPIs', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Invoice Studio' })).toBeVisible()
  // INV-2026-001 ($6,000.00 Paid) + INV-2026-002 ($3,888.00 Overdue) + INV-2026-003 ($5,605.00 Sent) = $15,493.00
  await expect(page.getByText('$15,493.00')).toBeVisible()
  await expect(page.getByTestId('invoice-totals')).toContainText('$6,000.00')
})

test('[A2] Creating a new invoice, adding a catalog service, and marking Paid persists across reload', async ({ page }) => {
  await page.getByRole('button', { name: 'New invoice' }).click()
  await expect(page.getByLabel('Invoice number')).toHaveValue('INV-2026-004')

  await page.getByRole('button', { name: 'Insert service' }).click()
  // $1,500 + $1,800 = $3,300.00
  await expect(page.getByTestId('invoice-totals')).toContainText('$3,300.00')

  await page.getByRole('button', { name: 'Mark paid' }).click()
  await page.reload()
  await expect(page.getByText('INV-2026-004').first()).toBeVisible()
})

test('[A3] Preview and Clients tabs work and allow adding a client', async ({ page }) => {
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await expect(page.getByTestId('invoice-preview')).toContainText('Alder & Finch Studio LLC')

  await page.getByRole('button', { name: 'Clients', exact: true }).click()
  await page.getByLabel('New client name').fill('Summit Robotics')
  await page.getByRole('button', { name: 'Add client' }).click()
  await expect(page.getByRole('table', { name: 'Client directory' })).toContainText('Summit Robotics')
})

test('[A4] Export HTML and CSV trigger file downloads', async ({ page }) => {
  const htmlDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export HTML' }).click()
  expect((await htmlDownload).suggestedFilename()).toBe('inv-2026-001.html')

  const csvDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export CSV' }).click()
  expect((await csvDownload).suggestedFilename()).toBe('invoices-ledger.csv')
})
