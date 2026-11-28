import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('[A1] Loads Product Pitch deck and navigates between slides', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Slide Deck' })).toBeVisible()
  await expect(page.locator('article')).toContainText('One Workspace, Shared Craft')

  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.locator('article')).toContainText('Why Modern Tools Feel Fragmented')
})

test('[A2] Editing a slide and adding a new slide persists across reload', async ({ page }) => {
  await page.getByLabel('Heading').fill('Lacuna Flagship Suite')
  await expect(page.locator('article')).toContainText('Lacuna Flagship Suite')

  await page.getByRole('button', { name: 'Add slide' }).click()
  await expect(page.locator('article')).toContainText('New Slide 5')

  await page.reload()
  await expect(page.locator('article')).toContainText('Lacuna Flagship Suite')
})

test('[A3] Presenter mode opens, navigates with keyboard, and closes on Escape', async ({ page }) => {
  await page.getByRole('button', { name: 'Present', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Presenter mode' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('Speaker notes:')

  await page.keyboard.press('ArrowRight')
  await expect(dialog).toContainText('Slide 2 / 4')

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('[A4] Export HTML and Markdown trigger file downloads', async ({ page }) => {
  const htmlDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export HTML' }).click()
  expect((await htmlDownload).suggestedFilename()).toBe('presentation.html')

  const mdDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export MD' }).click()
  expect((await mdDownload).suggestedFilename()).toBe('presentation.md')
})
