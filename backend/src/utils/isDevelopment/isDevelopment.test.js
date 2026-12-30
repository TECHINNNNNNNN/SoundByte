import test from 'node:test'
import assert from 'node:assert/strict'
import { isDevelopment } from './isDevelopment.js'

test('only when it says so, not when it was forgotten or misspelled', t => {
  const before = process.env.NODE_ENV
  t.after(() => { before === undefined ? delete process.env.NODE_ENV : (process.env.NODE_ENV = before) })

  process.env.NODE_ENV = 'development'
  assert.equal(isDevelopment(), true)

  for (const other of ['production', 'prod', '', 'Development']) {
    process.env.NODE_ENV = other
    assert.equal(isDevelopment(), false)
  }
  delete process.env.NODE_ENV
  assert.equal(isDevelopment(), false)
})
