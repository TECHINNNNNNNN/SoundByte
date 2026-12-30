import test from 'node:test'
import assert from 'node:assert/strict'
import { safetyHeaders } from './safetyHeaders.js'

test('sets the rules and lets the request go on', () => {
  let sent, wentOn = false

  safetyHeaders({}, { set: headers => { sent = headers } }, () => { wentOn = true })

  assert.ok(wentOn)
  assert.equal(sent['Cache-Control'], 'no-store')
  assert.match(sent['Content-Security-Policy'], /default-src 'none'/)
  assert.equal(sent['X-Content-Type-Options'], 'nosniff')
})
