import { test, expect, type Page } from '@playwright/test'
import { RELEASE } from '../src/lib/release'

// Production build only (`pnpm build && pnpm start`): the service worker is not registered by `next dev`.
// Sessions use Secure cookies there, so every call goes through the browser, never the request fixture.
const password = 'Local-test-password-2026!'

async function uiLogin(page: Page, email = 'alice@example.test') {
  await page.goto('/')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entrar en mi Navidad' }).click()
  await page.waitForURL('**/dashboard')
  await page.evaluate((id) => fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ seen_release: id }) }), RELEASE.id)
}

const imagesReady = (page: Page) => page.waitForFunction(() => {
  const imgs = [...document.querySelectorAll('main img')].filter(i => (i as HTMLImageElement).src.includes('/api/product-image')) as HTMLImageElement[]
  return imgs.length > 0 && imgs.every(i => i.complete && i.naturalWidth > 0)
}, null, { timeout: 30000 })

test('manifest, icons and worker make the app installable', async ({ request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest).toMatchObject({ name: 'Christmas Planner', display: 'standalone', start_url: '/dashboard' })
  expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)
  for (const icon of [...manifest.icons, { src: '/icons/apple-touch-icon.png' }, { src: '/icons/badge-96.png' }]) {
    const response = await request.get(icon.src)
    expect(response.status(), icon.src).toBe(200)
    expect(response.headers()['content-type']).toBe('image/png')
  }
  for (const path of ['/sw.js', '/offline.html', '/art/regalo.webp']) expect((await request.get(path)).status(), path).toBe(200)
})

test('worker caches product images, explains offline, shows pushes and forgets images on logout', async ({ page, context }) => {
  await uiLogin(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  let network = 0
  context.on('request', r => { if (r.serviceWorker() && r.url().includes('/api/product-image')) network++ })
  await page.goto('/my-wishes'); await imagesReady(page)
  expect(network).toBeGreaterThan(0)
  network = 0
  await page.goto('/dashboard'); await page.goto('/my-wishes'); await imagesReady(page)
  expect(network, 'images on a repeated visit come from the device cache').toBe(0)

  await page.goto('/dashboard')

  await context.grantPermissions(['notifications'], { origin: 'http://127.0.0.1:9000' })
  const cdp = await context.newCDPSession(page)
  const registration = new Promise<string>(resolve => cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
    const own = registrations.find((r: { scopeURL: string; isDeleted: boolean }) => r.scopeURL.startsWith('http://127.0.0.1:9000') && !r.isDeleted)
    if (own) resolve(own.registrationId)
  }))
  await cdp.send('ServiceWorker.enable')
  const registrationId = await registration
  expect(await page.evaluate(() => Notification.permission)).toBe('granted')
  const shown = () => page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map(n => ({ title: n.title, body: n.body, link: n.data?.link })))
  // CDP push delivery is occasionally dropped while the worker wakes up; the tag makes redelivery idempotent.
  const pushUntilShown = (payload: Record<string, string>, expected: object) => expect(async () => {
    await cdp.send('ServiceWorker.deliverPushMessage', { origin: 'http://127.0.0.1:9000', registrationId, data: JSON.stringify(payload) })
    await expect.poll(shown, { timeout: 2000 }).toContainEqual(expected)
  }).toPass({ timeout: 20000 })
  await pushUntilShown({ title: 'Bruno ha añadido un deseo', body: 'Jersey de lana', link: '/my-wishes', tag: 'e2e-1' }, { title: 'Bruno ha añadido un deseo', body: 'Jersey de lana', link: '/my-wishes' })
  // Only same-site paths can be opened from a notification.
  await pushUntilShown({ title: 'Enlace externo', body: 'x', link: '//evil.example/', tag: 'e2e-2' }, { title: 'Enlace externo', body: 'x', link: '/dashboard' })

  await context.setOffline(true)
  await page.goto('/dashboard').catch(() => null)
  await expect(page.getByRole('heading', { name: 'Ahora mismo no hay conexión' })).toBeVisible()
  await page.screenshot({ path: 'artifacts/redesign-6111/e2e/sin-conexion.png' })
  await context.setOffline(false)
  expect(await page.evaluate(() => caches.has('cp-images'))).toBe(true)
  await page.goto('/dashboard')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.getByRole('button', { name: 'Salir', exact: true }).click()
  await page.waitForURL(url => url.pathname === '/')
  await expect.poll(() => page.evaluate(() => caches.has('cp-images'))).toBe(false)
})

test('Mi cuenta offers notifications on this device when the server has push keys', async ({ page }) => {
  await uiLogin(page, 'bruno@example.test')
  await page.goto('/settings#avisos')
  const device = page.getByRole('switch', { name: 'Avisos en este dispositivo' })
  await expect(device).toBeEnabled()
  await expect(device).not.toBeChecked()
  // Headless Chromium has no push service: the failure must be explained and leave the switch off.
  await page.context().grantPermissions(['notifications'], { origin: 'http://127.0.0.1:9000' })
  await device.check({ force: true }).catch(() => null)
  await expect(page.getByText('Este navegador no ha podido activar los avisos', { exact: false })).toBeVisible()
  await expect(device).not.toBeChecked()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('heading', { name: 'Avisos' }).scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'artifacts/redesign-6111/e2e/avisos-dispositivo-mobile.png' })
})
