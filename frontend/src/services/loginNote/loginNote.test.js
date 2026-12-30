import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { isLeaving, noteLeaving, noteLogin, noteLogout, onOtherTabChange, readNote, seemsLoggedIn } from './loginNote.ts'

// What the browser keeps, shared by all tabs
function storage() {
  const kept = new Map()
  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, value),
    removeItem: (key) => kept.delete(key),
  }
}

const use = (localStorage) => Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true })

beforeEach(() => use(storage()))

test('remembers that someone is logged in, until they log out', () => {
  assert.equal(seemsLoggedIn(), false)
  noteLogin()
  assert.equal(seemsLoggedIn(), true)
  noteLogout()
  assert.equal(seemsLoggedIn(), false)
})

test('changes every time, so other tabs notice', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  noteLogin()
  const first = readNote()
  t.mock.timers.tick(1)
  noteLogin()
  assert.notEqual(readNote(), first)
})

test('someone who is leaving is no longer logged in', () => {
  noteLogin()
  noteLeaving()
  assert.equal(seemsLoggedIn(), false)
  assert.equal(isLeaving(), true)
  noteLogout()
  assert.equal(isLeaving(), false)
})

test('still works in this tab when the browser blocks localStorage', () => {
  const blocked = () => {
    throw new Error('blocked')
  }
  use({ getItem: blocked, setItem: blocked, removeItem: blocked })
  noteLogin()
  assert.equal(seemsLoggedIn(), true)
  noteLogout()
  assert.equal(seemsLoggedIn(), false)
})

test('hears about changes from other tabs, also when everything is cleared, until it stops listening', () => {
  globalThis.window = new EventTarget()
  const change = (key) => window.dispatchEvent(Object.assign(new Event('storage'), { key }))
  let heard = 0
  const stop = onOtherTabChange(() => heard++)

  change('patongko_login')
  change(null)
  change('something else')
  assert.equal(heard, 2)

  stop()
  change('patongko_login')
  assert.equal(heard, 2)
})
