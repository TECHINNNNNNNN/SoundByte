import test from 'node:test'
import assert from 'node:assert/strict'
import { makeAt } from './makeAt.js'

const at = time => new Date(`2027-01-04T${time}:00Z`)

test('half an hour before it is due', () => {
  assert.deepEqual(makeAt({ nextGenerationAt: at('09:00'), waitUntil: null }), at('08:30'))
})

test('later when it has to wait', () => {
  assert.deepEqual(makeAt({ nextGenerationAt: at('09:00'), waitUntil: at('08:46') }), at('08:46'))
  assert.deepEqual(makeAt({ nextGenerationAt: at('09:00'), waitUntil: at('08:10') }), at('08:30'))
})
