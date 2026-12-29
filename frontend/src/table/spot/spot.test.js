import test from 'node:test'
import assert from 'node:assert/strict'
import { spot } from './spot.ts'

test('grows and moves along with the photo', () => {
  assert.deepEqual(spot(2, [10, -5, 100, 50]), { left: 20, top: -10, width: 200, height: 100 })
})
