import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('[A1] Renders HEIC Converter, inspects sample EXIF tags, strips EXIF, and downloads clean WebP', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'HEIC Converter' })).toBeVisible()
  await page.getByRole('button', { name: 'Load sample EXIF photo' }).first().click()
  await expect(page.getByText('iPhone 16 Pro')).toBeVisible()
  await expect(page.getByText('Apple')).toBeVisible()

  await page.getByLabel('Output format').selectOption('webp')
  await page.getByRole('button', { name: 'Strip EXIF & convert' }).click()

  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download IMG_4021-sample-clean.webp' }).click()
  expect((await dl).suggestedFilename()).toBe('IMG_4021-sample-clean.webp')
})
