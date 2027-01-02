import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { cookieAnswer, giveAnswer, onAnswer, YEAR } from './cookieAnswer.ts'

const use = (localStorage) => Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true })

beforeEach(() => {
  const kept = new Map()
  use({ getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) })
  globalThis.window = new EventTarget()
})

test('nobody has said yes before we ask', () => {
  assert.equal(cookieAnswer(), null)
})

test('remembers the answer, and a new one takes its place', () => {
  giveAnswer('yes')
  assert.equal(cookieAnswer(), 'yes')
  giveAnswer('no')
  assert.equal(cookieAnswer(), 'no')
})

test('asks again after a year', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  giveAnswer('yes')
  t.mock.timers.tick(YEAR * 1000 - 1)
  assert.equal(cookieAnswer(), 'yes')
  t.mock.timers.tick(1)
  assert.equal(cookieAnswer(), null)
})

test('something strange in the browser is not a yes', () => {
  for (const strange of ['yes', 'yes since ', 'true', 'yes since soon']) {
    localStorage.setItem('patongko_cookies', strange)
    assert.notEqual(cookieAnswer(), 'yes', strange)
  }
})

test('still works in this tab when the browser blocks localStorage', () => {
  const blocked = () => {
    throw new Error('blocked')
  }
  use({ getItem: blocked, setItem: blocked })
  giveAnswer('no')
  assert.equal(cookieAnswer(), 'no')
})

test('tells who listens, also about other tabs, until they stop', () => {
  let heard = 0
  const stop = onAnswer(() => heard++)
  const inOtherTab = (key) => window.dispatchEvent(Object.assign(new Event('storage'), { key }))

  giveAnswer('yes')
  inOtherTab('patongko_cookies')
  inOtherTab('patongko_login')
  assert.equal(heard, 2)

  stop()
  giveAnswer('no')
  inOtherTab('patongko_cookies')
  assert.equal(heard, 2)
})
