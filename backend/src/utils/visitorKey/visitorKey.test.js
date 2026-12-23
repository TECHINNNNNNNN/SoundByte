import test from 'node:test'
import assert from 'node:assert/strict'
import { visitorKey } from './visitorKey.js'

test("uses the visitor's address, not Railway's", () => {
  assert.equal(visitorKey({ headers: { 'x-real-ip': '203.0.113.1' }, ip: '100.64.0.2' }), '203.0.113.1')
})

test('works without Railway, like on our own computer', () => {
  assert.equal(visitorKey({ headers: {}, ip: '127.0.0.1' }), '127.0.0.1')
})
