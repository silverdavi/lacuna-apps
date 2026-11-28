import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('[A1] Renders Code Schema Converter and infers TypeScript interfaces from JSON', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Code Schema Converter' })).toBeVisible()
  await expect(page.getByLabel('Generated schema')).toHaveValue(/export interface Order/)
  await expect(page.getByLabel('Generated schema')).toHaveValue(/export interface Customer/)
})

test('[A2] Switches to Zod and Go structs, downloads .go, and persists across reload', async ({ page }) => {
  await page.getByLabel('Target language').selectOption('zod')
  await expect(page.getByLabel('Generated schema')).toHaveValue(/OrderSchema = z\.object/)

  await page.getByLabel('Target language').selectOption('go')
  await expect(page.getByLabel('Generated schema')).toHaveValue(/type Order struct/)

  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download order.go' }).click()
  expect((await dl).suggestedFilename()).toBe('order.go')

  await page.reload()
  await expect(page.getByLabel('Target language')).toHaveValue('go')
})
