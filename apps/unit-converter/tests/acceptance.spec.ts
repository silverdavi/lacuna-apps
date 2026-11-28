import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('[A1] Renders Unit Converter and converts 100 km to miles', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Unit Converter' })).toBeVisible()
  await expect(page.getByText('62.137119 mi')).toBeVisible()
})

test('[A2] Switches to Temperature, converts 100 C to 212 F, exports CSV, and persists', async ({ page }) => {
  await page.getByLabel('Category').selectOption('temperature')
  await page.getByLabel('Value').fill('100')
  await expect(page.getByText('212 °F')).toBeVisible()

  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export CSV' }).click()
  expect((await dl).suggestedFilename()).toBe('temperature-conversion.csv')

  await page.reload()
  await expect(page.getByLabel('Category')).toHaveValue('temperature')
})
