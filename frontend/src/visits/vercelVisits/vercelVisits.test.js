import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { countForVercel } from './vercelVisits.ts'

let scripts

beforeEach(() => {
  scripts = []
  globalThis.window = {}
  globalThis.document = { createElement: () => ({ dataset: {} }), head: { append: (script) => scripts.push(script) } }
})

test('loads the script once, from our own site, and it may not count by itself', () => {
  countForVercel('/')
  countForVercel('/about')
  assert.equal(scripts.length, 1)
  assert.match(scripts[0].src, /^\/_vercel\//)
  assert.equal(scripts[0].dataset.disableAutoTrack, '1')
})

test('secret codes are taken off before anything is sent', () => {
  countForVercel('/reset-password')
  const [[name, clean]] = window.vaq // First in line, so it's there before the first page is counted
  assert.equal(name, 'beforeSend')
  const sent = clean({ type: 'pageview', url: 'https://example.com/reset-password?token=secret#secret' })
  assert.deepEqual(sent, { type: 'pageview', url: 'https://example.com/reset-password' })
  assert.equal(clean({ url: 'https://example.com/digest/secret' }).url, 'https://example.com/digest/one')
})

test('pages wait in line until the script is there', () => {
  countForVercel('/')
  countForVercel('/about')
  assert.deepEqual(window.vaq.slice(1), [
    ['pageview', { path: '/', route: '/' }],
    ['pageview', { path: '/about', route: '/about' }],
  ])
})

test('after that they go straight to the script', () => {
  countForVercel('/')
  const sent = []
  window.va = (...call) => sent.push(call)
  countForVercel('/login')
  assert.deepEqual(sent, [['pageview', { path: '/login', route: '/login' }]])
  assert.equal(scripts.length, 1)
})
