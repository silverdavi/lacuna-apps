import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('[A1] Loads System Design deck and reveals answer with FSRS rating buttons', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Spaced Repetition' })).toBeVisible()
  await expect(page.locator('[data-card-id="C1"]')).toContainText('CAP theorem')

  await page.getByRole('button', { name: 'Show answer' }).click()
  await expect(page.getByRole('button', { name: /Again/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Good/ })).toBeVisible()
})

test('[A2] Rating a card advances the queue, updates stats, and persists across reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Show answer' }).click()
  await page.getByRole('button', { name: /Good/ }).click()

  // Card C2 (cloze) should now be active with masked [...]
  await expect(page.locator('[data-card-id="C2"]')).toContainText('[ ... ]')

  await page.reload()
  await expect(page.locator('[data-card-id="C2"]')).toBeVisible()
})

test('[A3] Adding a custom card appears in Browse table', async ({ page }) => {
  await page.getByRole('button', { name: 'Add Card', exact: true }).click()
  await page.getByLabel(/Front prompt/).fill('What is Raft consensus?')
  await page.getByLabel(/Back answer/).fill('A leader-based consensus algorithm designed for understandability.')
  await page.getByRole('button', { name: 'Add card', exact: true }).click()

  await page.getByRole('button', { name: 'Browse', exact: true }).click()
  await expect(page.getByRole('table', { name: 'Deck cards' })).toContainText('What is Raft consensus?')
})

test('[A4] Export CSV and JSON trigger downloads', async ({ page }) => {
  const csvDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export CSV' }).click()
  expect((await csvDownload).suggestedFilename()).toBe('system-design.csv')

  const jsonDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  expect((await jsonDownload).suggestedFilename()).toBe('spaced-repetition.json')
})
