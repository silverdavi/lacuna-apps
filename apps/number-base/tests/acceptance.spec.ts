import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('[A1] Renders Number Base Converter and converts 3232235777 to 0xC0A80101 and 192.168.1.1', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Number Base Converter' })).toBeVisible()
  await expect(page.getByText('0xC0A80101')).toBeVisible()
  await expect(page.getByText('192.168.1.1')).toBeVisible()
})

test('[A2] Switches to Hex sample, exports JSON, and persists across reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Hex sample' }).click()
  await expect(page.getByText('3735928559')).toBeVisible()

  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  expect((await dl).suggestedFilename()).toBe('radix-conversion.json')

  await page.reload()
  await expect(page.getByLabel('Number value')).toHaveValue('DEADBEEF')
})
