import test from 'node:test'
import assert from 'node:assert/strict'
import { nextTryAt } from './nextTryAt.js'

const at = time => new Date(`2027-01-04T${time}:00Z`)

test('nothing to say while it can still come on time', () => {
  assert.equal(nextTryAt({ nextGenerationAt: at('09:00'), waitUntil: null }), null)
  assert.equal(nextTryAt({ nextGenerationAt: at('09:00'), waitUntil: at('08:46') }), null)
})

test('the next try once that is later', () => {
  assert.deepEqual(nextTryAt({ nextGenerationAt: at('09:00'), waitUntil: at('09:47') }), at('09:47'))
})
