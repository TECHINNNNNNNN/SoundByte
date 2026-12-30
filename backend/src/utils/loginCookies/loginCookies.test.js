import test from 'node:test'
import assert from 'node:assert/strict'
import { dropLogin, giveLogin, readAccessToken, readRefreshToken } from './loginCookies.js'

// Keeps cookies the way a browser would: one is only cleared when the path is the same
function browser() {
  const kept = {}
  return {
    kept,
    cookie: (name, value, options) => { kept[name] = { value, ...options } },
    clearCookie: (name, { path }) => { if (kept[name]?.path === path) delete kept[name] },
    request: () => ({ cookies: Object.fromEntries(Object.entries(kept).map(([name, { value }]) => [name, value])) }),
  }
}

const tokens = { accessToken: 'short', refreshToken: 'long' }

test('the browser brings back both tokens, until they log out', () => {
  const ann = browser()
  giveLogin(ann, tokens)
  assert.equal(readAccessToken(ann.request()), 'short')
  assert.equal(readRefreshToken(ann.request()), 'long')

  dropLogin(ann)
  assert.deepEqual(ann.kept, {})
})

test("no script can read them, and other sites can't use them", () => {
  const ann = browser()
  giveLogin(ann, tokens)
  for (const { httpOnly, sameSite } of Object.values(ann.kept)) {
    assert.equal(httpOnly, true)
    assert.equal(sameSite, 'strict')
  }
})

test('on the live site they only travel over a safe connection', t => {
  const before = process.env.NODE_ENV
  t.after(() => { before === undefined ? delete process.env.NODE_ENV : (process.env.NODE_ENV = before) })

  process.env.NODE_ENV = 'production'
  const ann = browser()
  giveLogin(ann, tokens)
  assert.ok(Object.values(ann.kept).every(({ secure }) => secure))
})

test('the refresh token lasts 7 days and only goes to the login routes', () => {
  const ann = browser()
  giveLogin(ann, tokens)
  const { access_token: access, refresh_token: refresh } = ann.kept
  assert.deepEqual([access.path, access.maxAge], ['/api', 15 * 60 * 1000])
  assert.deepEqual([refresh.path, refresh.maxAge], ['/api/auth', 7 * 24 * 60 * 60 * 1000])
})

test('someone without cookies has no tokens', () => {
  assert.equal(readAccessToken({}), undefined)
  assert.equal(readRefreshToken({ cookies: {} }), undefined)
})
