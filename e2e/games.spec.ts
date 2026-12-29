import { test, expect } from '@playwright/test'

for (const width of [390, 1440]) {
  test('separate game launchers at ' + width + 'px', async ({ browser, baseURL }) => {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 900 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: 'reduce',
    })
    await page.route('**/*', (r) =>
      new URL(r.request().url()).origin === baseURL ? r.continue() : r.abort(),
    )
    await page.goto('/library')
    const icon = page.getByRole('link', { name: 'Play Panel Street', exact: true })
    const runner = page.locator('footer .footer-runner')
    await expect(icon).toHaveAttribute('href', '/street')
    await expect(page.locator('a[href="/dash"]')).toHaveCount(1)
    await expect(page.locator('footer a[href="/street"]')).toHaveCount(0)
    await expect(runner).toHaveAttribute('href', '/dash')
    await expect(runner).toHaveText('Ink Dash')
    await runner.scrollIntoViewIfNeeded()
    await expect.poll(() => runner.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      return Math.abs(rect.x + rect.width / 2 - document.documentElement.clientWidth / 2)
    })).toBeLessThan(2)
    await icon.click()
    await expect(page).toHaveURL(/\/street$/)
    await expect(page.getByRole('heading', { name: 'Panel Street' })).toBeVisible()
    await page.goto('/library')
    await runner.click()
    await expect(page).toHaveURL(/\/dash$/)
    await expect(page.getByRole('heading', { name: 'Ink Dash' })).toBeVisible()
    await page.close()
  })
}
