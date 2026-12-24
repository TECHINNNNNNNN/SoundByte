import test from 'node:test'
import assert from 'node:assert/strict'
import { tidyName } from './tidyName.js'

test('takes out extra spaces', () => {
  assert.equal(tidyName('  Ann   Lee '), 'Ann Lee')
})

test('takes 50 characters but not 51', () => {
  assert.equal(tidyName('a'.repeat(50)).length, 50)
  assert.equal(tidyName('a'.repeat(51)), null)
})

test('refuses an empty name or something that is not text', () => {
  for (const name of ['', '   ', undefined, null, 42, { set: 'x' }]) {
    assert.equal(tidyName(name), null)
  }
})
