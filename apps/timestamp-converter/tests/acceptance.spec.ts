import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('[A1] Renders Timestamp Converter and converts 1700000000 to ISO 8601', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Timestamp Converter' })).toBeVisible()
  await expect(page.getByText('2023-11-14T22:13:20.000Z')).toBeVisible()
})

test('[A2] Loads ISO sample, exports JSON, and persists across reload', async ({ page }) => {
  await page.getByRole('button', { name: 'ISO sample' }).click()
  await expect(page.getByText('1767225600', { exact: true })).toBeVisible()

  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  expect((await dl).suggestedFilename()).toBe('timestamp.json')

  await page.reload()
  await expect(page.getByLabel('Timestamp or date')).toHaveValue('2026-01-01T00:00:00Z')
})
