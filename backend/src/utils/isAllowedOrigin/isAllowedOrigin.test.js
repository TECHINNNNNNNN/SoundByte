import test from 'node:test'
import assert from 'node:assert/strict'
import { isAllowedOrigin } from './isAllowedOrigin.js'

const site = 'https://sound-byte-kappa.vercel.app'

test('allows our own site', () => {
  assert.equal(isAllowedOrigin(site, [site]), true)
})

test('allows our own site when the setting ends with a slash', () => {
  assert.equal(isAllowedOrigin(site, [`${site}/`]), true)
})

test('allows requests with no origin, like Stripe webhooks', () => {
  assert.equal(isAllowedOrigin(undefined, [site]), true)
})

test('blocks everyone else', () => {
  const strangers = [
    'https://some-strangers-app.vercel.app',
    'https://x.vercel.app.example.com',
    `${site}.example.com`,
    'http://sound-byte-kappa.vercel.app',
    'https://example.com',
    'null'
  ]
  for (const origin of strangers) {
    assert.equal(isAllowedOrigin(origin, [site]), false, origin)
  }
})

test('blocks every site when no address is set', () => {
  assert.equal(isAllowedOrigin(site, []), false)
})
