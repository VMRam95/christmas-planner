import { test, expect, type APIRequestContext, type PlaywrightWorkerArgs } from '@playwright/test'
import { RELEASE } from '../src/lib/release'

const password = 'Local-test-password-2026!'
const ADMIN = 'victor.95.manuel@gmail.com'
const MEMBERS = ['alice@example.test', 'bruno@example.test', 'clara@example.test']
const shots = 'artifacts/redesign-6111/e2e-v2/'
type Member = { id: string; name: string; email: string }

const session = async (playwright: PlaywrightWorkerArgs['playwright'], email: string) => {
  const request = await playwright.request.newContext({ baseURL: 'http://127.0.0.1:9000' })
  expect((await request.post('/api/auth', { data: { email, password } })).status()).toBe(200)
  return request
}
// Signs the browser page in and skips the release notes that open on a member's first visit.
const signIn = async (request: APIRequestContext, email: string) => {
  expect((await request.post('/api/auth', { data: { email, password } })).status()).toBe(200)
  expect((await request.put('/api/settings', { data: { seen_release: RELEASE.id } })).status()).toBe(200)
}
const mine = async (request: APIRequestContext) => (await (await request.get('/api/secret-santa')).json()).data

test('Secret Santa: admin draws, each member sees only their own recipient, notices respect privacy', async ({ playwright, page }) => {
  const started = Date.now()
  const anonymous = await playwright.request.newContext({ baseURL: 'http://127.0.0.1:9000' })
  expect((await anonymous.get('/api/secret-santa')).status()).toBe(401)
  expect((await anonymous.get('/api/admin/secret-santa')).status()).toBe(403)

  const admin = await session(playwright, ADMIN)
  const members: Member[] = (await (await admin.get('/api/admin/users')).json()).data
  const byEmail = (email: string) => members.find(m => m.email === email)!
  const [alice, bruno, clara, boss] = [...MEMBERS, ADMIN].map(byEmail)
  const participants = [alice, bruno, clara, boss]

  // Members cannot configure, run or reset the draw.
  const aliceApi = await session(playwright, alice.email)
  for (const method of ['get', 'put', 'post', 'delete'] as const) expect((await aliceApi[method]('/api/admin/secret-santa', { data: {} })).status()).toBe(403)

  // Start from a clean draft for this season.
  if ((await (await admin.get('/api/admin/secret-santa')).json()).data.draw?.status === 'drawn') expect((await admin.delete('/api/admin/secret-santa')).status()).toBe(200)
  const config = (body: object) => admin.put('/api/admin/secret-santa', { data: body })
  expect((await config({ participant_ids: [alice.id, 'not-a-member'], exclusions: [] })).status()).toBe(400)
  expect((await admin.put('/api/admin/secret-santa', { data: { participant_ids: [], exclusions: [] }, headers: { Origin: 'https://evil.example' } })).status()).toBe(403)
  // Alice cannot give to anyone when she is excluded with both other participants.
  expect((await config({ participant_ids: [alice.id, bruno.id, clara.id], exclusions: [[alice.id, bruno.id], [alice.id, clara.id]] })).status()).toBe(200)
  const impossible = await admin.post('/api/admin/secret-santa')
  expect(impossible.status()).toBe(422)
  expect((await mine(aliceApi)).draw.status).toBe('draft')
  expect((await config({ participant_ids: participants.map(p => p.id), exclusions: [], budget: '30 €', exchange_date: '2026-12-24' })).status()).toBe(200)

  // The administrator adds an exclusion and runs the draw from the admin screen.
  await signIn(page.request, ADMIN)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/admin')
  const section = page.locator('#amigo-invisible')
  await expect(section.getByText('Sin sortear', { exact: true })).toBeVisible()
  for (const p of participants) await expect(section.getByRole('checkbox', { name: p.name })).toBeChecked()
  await section.getByLabel('Primera persona de la pareja').selectOption(alice.id)
  await section.getByLabel('Segunda persona de la pareja').selectOption(bruno.id)
  await section.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(section.getByText(`${alice.name} y ${bruno.name}`)).toBeVisible()
  await section.scrollIntoViewIfNeeded()
  await page.screenshot({ path: shots + 'admin-configuracion-movil.png', fullPage: true })
  await section.getByRole('button', { name: 'Hacer el sorteo' }).click()
  await page.getByRole('button', { name: 'Sortear y avisar' }).click()
  await expect(section.getByText('Sorteado', { exact: true })).toBeVisible()
  // Three synthetic mailboxes reach Mailpit; the administrator's real address is refused by the local adapter.
  await expect(section.getByRole('status')).toContainText('3 correos enviados, 1 fallidos')
  await page.screenshot({ path: shots + 'admin-sorteado-movil.png', fullPage: true })

  // The admin view never carries the result.
  const adminView = (await (await admin.get('/api/admin/secret-santa')).json()).data
  expect(Object.keys(adminView).sort()).toEqual(['draw', 'exclusions', 'participant_ids'])
  expect(JSON.stringify(adminView)).not.toMatch(/receiver|giver|recipient/)
  expect(adminView.exclusions).toHaveLength(1)

  // Each participant sees exactly one recipient; together they form a valid draw that respects the exclusion.
  const result = new Map<string, string>()
  for (const p of participants) {
    const api = p.email === ADMIN ? admin : await session(playwright, p.email)
    const data = await mine(api)
    expect(Object.keys(data).sort()).toEqual(['draw', 'participating', 'recipient'])
    expect(Object.keys(data.recipient).sort()).toEqual(['avatar_url', 'id', 'name'])
    expect(data.draw).toEqual({ year: data.draw.year, budget: '30 €', exchange_date: '2026-12-24', status: 'drawn' })
    expect(data.recipient.id).not.toBe(p.id)
    result.set(p.id, data.recipient.id)
  }
  expect(new Set(result.values()).size).toBe(participants.length)
  expect(result.get(alice.id)).not.toBe(bruno.id)
  expect(result.get(bruno.id)).not.toBe(alice.id)

  // Bell notice for members.
  const bell = (await (await aliceApi.get('/api/notifications')).json()).data
  const list = Array.isArray(bell) ? bell : bell.notifications
  expect(list.some((n: { title: string; link: string }) => n.title === 'Ya tienes amigo invisible' && n.link === '/amigo-invisible')).toBe(true)

  // Emails reach only synthetic mailboxes and never name the recipient.
  const mailpit = await playwright.request.newContext()
  const messages = (await (await mailpit.get('http://127.0.0.1:56494/api/v1/messages?limit=100')).json()).messages
    .filter((m: { Subject: string; Created: string }) => m.Subject === 'Ya tienes amigo invisible' && Date.parse(m.Created) >= started - 1000)
  expect(messages.map((m: { To: { Address: string }[] }) => m.To[0].Address).sort()).toEqual([...MEMBERS].sort())
  for (const message of messages) {
    const detail = await (await mailpit.get('http://127.0.0.1:56494/api/v1/message/' + message.ID)).json()
    const giver = byEmail(message.To[0].Address)
    const recipient = members.find(m => m.id === result.get(giver.id))!
    expect(detail.HTML).toContain('/amigo-invisible')
    expect(detail.HTML).toContain('30 €')
    expect(detail.HTML).not.toContain(recipient.name)
  }

  // A drawn configuration is locked until the administrator repeats the draw.
  expect((await config({ participant_ids: participants.map(p => p.id), exclusions: [] })).status()).toBe(409)
  expect((await admin.post('/api/admin/secret-santa')).status()).toBe(409)

  // Members reveal their own recipient on demand and can open their letter.
  await signIn(page.request, alice.email)
  await page.goto('/amigo-invisible')
  await expect(page.getByRole('heading', { name: 'Ya tienes amigo invisible' })).toBeVisible()
  const target = members.find(m => m.id === result.get(alice.id))!
  await expect(page.getByText(target.name, { exact: true })).toHaveCount(0)
  await page.screenshot({ path: shots + 'miembro-oculto-movil.png', fullPage: true })
  await page.getByRole('button', { name: 'Descubrir a quién le regalo' }).click()
  await expect(page.getByRole('heading', { name: target.name })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver su carta' })).toHaveAttribute('href', '/family/' + target.id)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.screenshot({ path: shots + 'miembro-revelado-movil.png', fullPage: true })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.screenshot({ path: shots + 'miembro-revelado-escritorio.png', fullPage: true })
  await page.goto('/dashboard')
  await expect(page.getByRole('link', { name: /Amigo invisible/ }).first()).toBeVisible()

  // Repeating clears every member's result, then a new draw works again.
  expect((await admin.delete('/api/admin/secret-santa')).status()).toBe(200)
  expect(await mine(aliceApi)).toMatchObject({ participating: true, recipient: null, draw: { status: 'draft' } })
  expect((await admin.post('/api/admin/secret-santa')).status()).toBe(200)
  expect((await mine(aliceApi)).recipient).not.toBeNull()
  await signIn(page.request, ADMIN)
  await page.goto('/admin')
  await page.locator('#amigo-invisible').scrollIntoViewIfNeeded()
  await page.screenshot({ path: shots + 'admin-sorteado-escritorio.png', fullPage: true })
})
