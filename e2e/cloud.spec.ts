import { test, expect, type Page } from '@playwright/test'
import { firebaseConfig } from '../lib/firebase-config'
const base = 'http://127.0.0.1:3053'
const uid = process.env.TEST_READER
async function login(page: Page, uid = process.env.TEST_READER) {
  const now = Math.floor(Date.now() / 1000)
  const claims = {
    aud: firebaseConfig.projectId,
    iss: 'https://securetoken.google.com/' + firebaseConfig.projectId,
    sub: uid,
    iat: now,
    auth_time: now,
    exp: now + 3600,
  }
  const idToken = 'e30.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.' + uid
  const user = { localId: uid, email: 'reader@example.invalid', displayName: 'Test reader' }
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin === base) return route.continue()
    if (url.hostname !== 'identitytoolkit.googleapis.com') return route.abort()
    return route.fulfill({
      json: url.pathname.endsWith(':lookup')
        ? { users: [user] }
        : { ...user, idToken, expiresIn: '3600', refreshToken: 'fixture' },
    })
  })
  await page.goto(base + '/library')
  await page.locator('.sign-in').click()
  await page.fill('#auth-email', user.email)
  await page.fill('input[type=password]', 'fixture-value')
  await page.locator('.auth-form .primary').click()
  await expect(page.getByText('Synced', { exact: true })).toBeVisible({ timeout: 25000 })
}
test('library and page 12 travel between isolated devices', async ({ browser }) => {
  test.skip(!uid)
  test.setTimeout(260000)
  const desktop = await browser.newPage()
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  await login(desktop)
  await desktop.goto(base + '/browse?q=Saga')
  const save = desktop.locator('[data-series=saga] .quick-save')
  await expect(desktop.getByLabel('Reader profile')).toBeEnabled()
  await expect(save).toBeEnabled()
  const wait = (p: Page) =>
    p.waitForResponse((r) => r.url().endsWith('/api/sync') && r.request().method() === 'PUT' && r.ok())
  await Promise.all([wait(desktop), save.click()])
  const read = base + '/read/pepper-carrot/36'
  await desktop.goto(read)
  await desktop.getByLabel('Switch to pages').click()
  const range = desktop.getByLabel('Go to page')
  await range.focus()
  await range.press('Home')
  for (let i = 0; i < 11; i++) await range.press('ArrowRight')
  await expect(range).toHaveValue('12')
  await expect
    .poll(async () =>
      desktop.evaluate(
        () =>
          Object.keys(localStorage)
            .filter((k) => k.endsWith(':room'))
            .map(
              (k) => JSON.parse(JSON.parse(localStorage[k]).clean || '{}').positions?.['pepper-carrot/36'],
            )[0],
      ),
    )
    .toBe(11)
  await login(phone)
  await expect(phone.locator('[data-series=saga]')).toBeVisible()
  await phone.goto(read)
  await expect(phone.getByLabel('Go to page')).toHaveValue('12')
  await desktop.goto(base + '/library')
  await phone.getByLabel('Switch to pages').click()
  await Promise.all([wait(phone), phone.getByLabel('Next page').click()])
  await desktop.getByText('Sync now').click()
  await expect
    .poll(() =>
      desktop.evaluate(
        (key) => JSON.parse(localStorage.getItem(key) || '{}').positions?.['pepper-carrot/36'],
        'ct-room-v1-' + uid,
      ),
    )
    .toBe(12)
  await phone.getByLabel('Go to page').press('End')
  await phone.getByRole('button', { name: 'Log episode' }).click()
  await expect(phone.getByRole('button', { name: 'Read again' })).toBeVisible()
  await expect
    .poll(() =>
      phone.evaluate(
        (key) =>
          JSON.parse(JSON.parse(localStorage.getItem(key) || '{}').clean || '{}').finished?.includes(
            'pepper-carrot/36',
          ),
        'ct-rev:' + uid + ':room',
      ),
    )
    .toBe(true)
  await desktop.getByText('Sync now').click()
  await expect
    .poll(() =>
      desktop.evaluate(
        (key) => JSON.parse(localStorage.getItem(key) || '{}').finished?.includes('pepper-carrot/36'),
        'ct-room-v1-' + uid,
      ),
    )
    .toBe(true)
  await phone.getByRole('button', { name: 'Read again' }).click()
  await expect(phone.getByLabel('Go to page')).toHaveValue('1')
  await expect
    .poll(() =>
      phone.evaluate(
        (key) =>
          JSON.parse(JSON.parse(localStorage.getItem(key) || '{}').clean || '{}').finished?.includes(
            'pepper-carrot/36',
          ),
        'ct-rev:' + uid + ':room',
      ),
    )
    .toBe(false)
  await phone.close()
  await desktop.close()
})
test('guest migration, discovery controls, Studio, GIF and logout', async ({ browser }) => {
  test.skip(!uid)
  test.setTimeout(320000)
  const desktop = await browser.newPage({ reducedMotion: 'reduce' })
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  await desktop.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()))
  await desktop.goto(base + '/browse?q=Saga%20%231')
  await expect(desktop.locator('[data-series=saga] .cover-link')).toHaveAttribute(
    'href',
    '/series/saga?issue=1#issues',
  )
  await desktop.goto(base + '/browse?q=zombie%20apocalypse')
  await expect(desktop.locator('[data-series=walking-dead]')).toBeVisible()
  await desktop.goto(base + '/browse')
  for (const id of ['invincible', 'berserk']) {
    const save = desktop.locator('[data-series=' + id + '] .quick-save')
    await save.click()
    await expect(save).toHaveAttribute('aria-pressed', 'true')
  }
  await desktop.goto(base + '/read/pepper-carrot/1')
  await desktop.getByLabel('Switch to pages').click()
  await desktop.getByLabel('Next page').click()
  await expect(desktop.getByLabel('Go to page')).toHaveValue('2')
  await login(desktop)
  await desktop.getByText('Merge guest data').click()
  await expect(desktop.getByText('Merge guest data')).toHaveCount(0)
  await desktop.goto(base)
  await expect(desktop.getByLabel('Reader profile')).toBeEnabled()
  const dismiss = desktop.locator('.dismiss-pick').first()
  await expect(dismiss).toBeVisible()
  const label = await dismiss.getAttribute('aria-label')
  await dismiss.click()
  await expect(desktop.getByLabel(label!)).toHaveCount(0)
  await desktop.goto(base + '/studio')
  await expect(desktop.getByLabel('Reader profile')).toBeEnabled()
  await desktop.getByLabel('Comic title').fill('Sky Patrol')
  await desktop.getByRole('button', { name: 'Projects', exact: true }).click()
  const stored = desktop.waitForResponse(
    (r) =>
      r.url().endsWith('/api/sync') &&
      r.request().method() === 'PUT' &&
      r.request().postDataJSON().kind === 'projects' &&
      r.ok(),
  )
  await desktop.getByText('Save a copy', { exact: false }).click()
  await stored
  await login(mobile)
  await expect(mobile.locator('[data-series=invincible]')).toBeVisible()
  await expect(mobile.locator('[data-series=berserk]')).toBeVisible()
  await mobile.goto(base + '/read/pepper-carrot/1')
  await expect(mobile.getByLabel('Go to page')).toHaveValue('2')
  await mobile.goto(base + '/studio')
  await expect(mobile.getByLabel('Reader profile')).toBeEnabled()
  await mobile.getByRole('button', { name: 'Projects', exact: true }).click()
  await mobile.getByRole('button', { name: 'Sky Patrol', exact: true }).click()
  await expect(mobile.getByLabel('Comic title')).toHaveValue('Sky Patrol')
  const download = mobile.waitForEvent('download', { timeout: 90000 })
  await mobile.getByLabel('Save GIF').click()
  const file = await (await download).path()
  const { readFile } = await import('node:fs/promises')
  const bytes = await readFile(file)
  expect(bytes.subarray(0, 6).toString()).toBe('GIF89a')
  expect(bytes.at(-1)).toBe(59)
  await mobile.goto(base + '/library')
  await mobile.getByLabel('Reader profile').click()
  await mobile.getByRole('button', { name: 'Sign out' }).click()
  await expect(mobile.locator('.sign-in')).toBeVisible()
  await expect(mobile.locator('[data-series=invincible]')).toHaveCount(0)
  await login(mobile, uid + '-second')
  await expect(mobile.locator('[data-series=invincible]')).toHaveCount(0)
  await mobile.goto(base + '/studio')
  await expect(mobile.getByLabel('Reader profile')).toBeEnabled()
  await mobile.getByRole('button', { name: 'Projects', exact: true }).click()
  await expect(mobile.getByRole('button', { name: 'Sky Patrol', exact: true })).toHaveCount(0)
  await mobile.close()
  await desktop.close()
})

test('offline edits require a choice after another device changes the library', async ({ browser }) => {
  test.skip(!uid)
  test.setTimeout(180000)
  const first = await browser.newPage({ reducedMotion: 'reduce' })
  const second = await browser.newPage({ reducedMotion: 'reduce' })
  await login(first)
  await login(second)
  for (const [page, title] of [
    [first, 'Akira'],
    [second, 'Paper Girls'],
  ] as const) {
    await page.goto(base + '/browse?q=' + encodeURIComponent(title))
    await expect(page.getByLabel('Reader profile')).toBeEnabled()
  }
  await first.context().setOffline(true)
  const save = first.locator('[data-series=akira] .quick-save')
  await save.click()
  await expect(save).toHaveAttribute('aria-pressed', 'true')
  const stored = second.waitForResponse(
    (r) => r.url().endsWith('/api/sync') && r.request().method() === 'PUT' && r.ok(),
  )
  await second.locator('[data-series=paper-girls] .quick-save').click()
  await stored
  await first.context().setOffline(false)
  await first.goto(base + '/library')
  await expect(first.getByText('Choose a version')).toBeVisible()
  await expect(first.locator('[data-series=akira]')).toBeVisible()
  await first.getByText('Use cloud').click()
  await expect(first.getByText('Synced', { exact: true })).toBeVisible()
  await expect(first.locator('[data-series=paper-girls]')).toBeVisible()
  await expect(first.locator('[data-series=akira]')).toHaveCount(0)
  await first.close()
  await second.close()
})
