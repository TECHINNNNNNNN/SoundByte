import test from 'node:test'
import assert from 'node:assert/strict'
import { isRetry } from './isRetry.js'

const at = time => new Date(`2027-01-${time}:00Z`)
const nextGenerationAt = at('04T09:00')

test('a first try', () => {
  assert.equal(isRetry({ nextGenerationAt, waitUntil: null }), false)
  assert.equal(isRetry({ nextGenerationAt, waitUntil: at('03T09:46') }), false)
})

test('tried before', () => {
  assert.equal(isRetry({ nextGenerationAt, waitUntil: at('04T08:46') }), true)
  assert.equal(isRetry({ nextGenerationAt, waitUntil: at('04T09:47') }), true)
})
