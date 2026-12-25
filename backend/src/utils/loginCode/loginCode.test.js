import test from 'node:test'
import assert from 'node:assert/strict'
import { loginCode } from './loginCode.js'

test('makes a long code that fits in a link as it is', () => {
  const code = loginCode()
  assert.equal(Buffer.from(code, 'base64url').length, 32)
  assert.equal(encodeURIComponent(code), code)
})

test('never makes the same one twice', () => {
  assert.equal(new Set(Array.from({ length: 1000 }, loginCode)).size, 1000)
})

test("doesn't depend on the clock or Math.random", t => {
  t.mock.method(Date, 'now', () => 0)
  t.mock.method(Math, 'random', () => 0.5)
  assert.notEqual(loginCode(), loginCode())
})
