import test from 'node:test'
import assert from 'node:assert/strict'
import { inCookies, inMessage } from './tokenTravel.js'

const tokens = { accessToken: 'short', refreshToken: 'long' }

// Writes down which cookies and headers an answer gets
function answer() {
  const cookies = [], headers = {}
  return {
    cookies,
    headers,
    cookie: name => cookies.push(name),
    clearCookie: name => cookies.push(name),
    set: (name, value) => { headers[name] = value }
  }
}

test("the website's tokens never go in the answer, where a script could read them", () => {
  const res = answer()
  assert.equal(inCookies.give(res, tokens), undefined)
  assert.deepEqual(res.cookies, ['access_token', 'refresh_token'])
})

test('the app gets its tokens in the answer, no cookies, and nobody may keep a copy', () => {
  const res = answer()
  assert.deepEqual(inMessage.give(res, tokens), tokens)
  inMessage.drop(res)
  assert.deepEqual(res.cookies, [])
  assert.equal(res.headers['Cache-Control'], 'no-store')
})

test('each one only looks for the refresh token in its own place', () => {
  const onlyCookie = { cookies: { refresh_token: 'long' } }
  const onlyMessage = { cookies: {}, body: { refreshToken: 'long' } }
  assert.equal(inCookies.read(onlyCookie), 'long')
  assert.equal(inCookies.read(onlyMessage), undefined)
  assert.equal(inMessage.read(onlyMessage), 'long')
  assert.equal(inMessage.read(onlyCookie), undefined)
})
