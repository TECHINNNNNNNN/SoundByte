import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { isLeaving, noteLogin, readNote, seemsLoggedIn } from '../loginNote/loginNote.ts'
import { takeTurns } from '../takeTurns/takeTurns.ts'
import { endLogin } from './endLogin.ts'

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
  noteLogin()
})

test('logs out, and nothing is left', async () => {
  let asked = 0
  await endLogin(async () => { asked++ })
  assert.equal(asked, 1)
  assert.equal(readNote(), null)
})

test('every tab counts as logged out right away, before the server answers', async () => {
  const going = endLogin(async () => assert.equal(seemsLoggedIn(), false))
  assert.equal(seemsLoggedIn(), false)
  await going
})

test('when the server is gone it finishes the next time', async (t) => {
  t.mock.method(console, 'error', () => {})
  await endLogin(async () => { throw new Error('server is gone') })
  assert.equal(seemsLoggedIn(), false)
  assert.equal(isLeaving(), true)

  await endLogin(async () => {})
  assert.equal(readNote(), null)
})

test("doesn't throw out someone who logged in while it waited", async () => {
  const login = takeTurns(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5))
    noteLogin()
  })
  await endLogin(async () => assert.fail('logged them out'))
  await login
  assert.equal(seemsLoggedIn(), true)
})
