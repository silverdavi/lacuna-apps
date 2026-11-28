import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('[A1] Renders CSS Unit Converter and converts 24 to 1.5rem and React style JSON', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'CSS Unit Converter' })).toBeVisible()
  await expect(page.getByText('1.5rem').first()).toBeVisible()
  await expect(page.getByLabel('Converted styles')).toHaveValue(/"alignItems": "center"/)
})

test('[A2] Downloads styles.json and persists root font size across reload', async ({ page }) => {
  await page.getByLabel('Root font size').fill('12')
  await expect(page.getByText('2rem').first()).toBeVisible()

  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download styles.json' }).click()
  expect((await dl).suggestedFilename()).toBe('styles.json')

  await page.reload()
  await expect(page.getByLabel('Root font size')).toHaveValue('12')
})
