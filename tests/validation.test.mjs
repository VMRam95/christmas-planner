import { test } from 'node:test'
import assert from 'node:assert/strict'
import { giftError, isId, isEmail, passwordError, parseSubscription, sizesError, hasSizes } from '../src/lib/validation.ts'
test('reject empty/oversized titles, incorrect types and out-of-range priorities', () => {
  for (const title of ['', '  ', 4, 'x'.repeat(121)]) assert.ok(giftError({ title }))
  for (const priority of [0, 4, '2', null]) assert.ok(giftError({ title: 'Libro', priority }))
  assert.ok(giftError({ title: 'Libro', description: {} }))
  // Wishes need a product link; surprise gifts and partial updates without it do not.
  for (const url of [undefined, '', '   ']) assert.equal(giftError({ title: 'Libro', url }, false, true), 'Añade el enlace del producto.')
  assert.equal(giftError({ title: 'Libro', url: 'https://tienda.com/libro' }, false, true), null)
  assert.equal(giftError({ title: 'Libro' }), null)
  assert.equal(giftError({ priority: 2 }, true, true), null)
  assert.ok(giftError({ url: '' }, true, true))
  assert.ok(giftError({ title: 'Libro', description: 'x'.repeat(2001) }))
})
test('URLs reject scripts, relative URLs and embedded credentials', () => {
  for (const url of ['javascript:alert(1)', 'ftp://example.test', '/relative', 'https://user:password@example.test']) assert.ok(giftError({ title: 'Libro', url }))
  assert.equal(giftError({ title: 'Libro', url: 'https://example.test/libro', priority: 2 }), null)
  assert.equal(giftError({ title: 'Libro', url: '', description: null }), null)
  assert.equal(giftError({ description: 'Actualizado' }, true), null)
})
test('IDs and emails reject malformed values without throwing', () => {
  assert.equal(isId('00000000-0000-4000-8000-000000000001'), true)
  for (const value of [null, [], 'arbitrary', 123]) assert.equal(isId(value), false)
  assert.equal(isEmail('family@example.test'), true)
  for (const value of ['invalid', 'a b@example.test', null, 12]) assert.equal(isEmail(value), false)
})

test('password limits accept long phrases and reject invalid boundary values', () => {
  for (const value of [null, 12, '', 'x'.repeat(11), 'x'.repeat(129)]) assert.ok(passwordError(value))
  for (const value of ['x'.repeat(12), 'x'.repeat(128), 'cuatro palabras para recordar']) assert.equal(passwordError(value), null)
})

test('push subscriptions need an https endpoint and base64url keys within limits', () => {
  const keys = { p256dh: 'B' + 'A'.repeat(86), auth: 'q1w2e3r4t5y6u7i8o9p0Aa' }
  assert.deepEqual(parseSubscription({ endpoint: 'https://push.example/abc', keys, expirationTime: null }), { endpoint: 'https://push.example/abc', ...keys })
  for (const endpoint of ['http://push.example/abc', 'javascript:alert(1)', 'nota url', 'https://x/' + 'a'.repeat(2048), 4]) assert.equal(parseSubscription({ endpoint, keys }), null)
  for (const bad of [{ ...keys, p256dh: 'con espacios' }, { ...keys, auth: 'x'.repeat(65) }, { ...keys, p256dh: 'A'.repeat(257) }, { p256dh: keys.p256dh }, null]) assert.equal(parseSubscription({ endpoint: 'https://push.example/abc', keys: bad }), null)
  for (const value of [null, undefined, 'texto', [], {}]) assert.equal(parseSubscription(value), null)
})
test('sizes are required together and limited to 20 characters', () => {
  const sizes = { shoe_size: '42,5', top_size: 'M', bottom_size: '40' }
  assert.equal(sizesError(sizes), null)
  assert.equal(hasSizes(sizes), true)
  for (const bad of ['', '   ', 'x'.repeat(21), 42, null, undefined]) assert.ok(sizesError({ ...sizes, top_size: bad }))
  for (const missing of ['', '  ', null, undefined]) assert.equal(hasSizes({ ...sizes, top_size: missing }), false)
  assert.ok(sizesError({ shoe_size: '42' }))
})
