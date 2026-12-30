import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { isLeaving, noteLeaving, noteLogin, noteLogout, readNote, seemsLoggedIn } from '../loginNote/loginNote.ts'
import { renewLogin } from './renewLogin.ts'

// One browser: what it keeps, and its turns
beforeEach(() => {
  const kept = new Map()
  const localStorage = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, value),
    removeItem: (key) => kept.delete(key),
  }
  let last = Promise.resolve()
  const locks = { request: (_name, job) => (last = last.catch(() => {}).then(job)) }
  Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true })
  Object.defineProperty(globalThis, 'navigator', { value: { locks }, configurable: true })
})

const refuse = (status) => async () => {
  throw Object.assign(new Error('refused'), { response: status && { status } })
}

test('renews, and tells the other tabs', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  noteLogin()
  const before = readNote()
  t.mock.timers.tick(1000)
  assert.equal(await renewLogin(async () => {}), true)
  assert.notEqual(readNote(), before)
})

test('five requests that fail together ask the server only once', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  noteLogin()
  t.mock.timers.tick(1000)
  let asked = 0
  const answers = await Promise.all(Array.from({ length: 5 }, () => renewLogin(async () => { asked++ })))
  assert.deepEqual(answers, [true, true, true, true, true])
  assert.equal(asked, 1)
})

test('a 401 means the login is over', async () => {
  noteLogin()
  assert.equal(await renewLogin(refuse(401)), false)
  assert.equal(seemsLoggedIn(), false)
})

test('nobody is logged out because the server is busy or gone', async () => {
  noteLogin()
  for (const status of [500, 429, undefined]) {
    assert.equal(await renewLogin(refuse(status)), false)
    assert.equal(seemsLoggedIn(), true)
  }
})

test("doesn't ask when another tab logged out first", async () => {
  noteLogin()
  const renewing = renewLogin(async () => assert.fail('asked the server'))
  noteLogout()
  assert.equal(await renewing, false)
})

test("logging out while we're asking still counts", async () => {
  noteLogin()
  assert.equal(await renewLogin(async () => noteLeaving()), false)
  assert.equal(isLeaving(), true)
})
