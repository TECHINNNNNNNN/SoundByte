import test from 'node:test'
import assert from 'node:assert/strict'
import { hills } from './hills.js'

const walk = height => Array.from({ length: 500 }, (_, i) => height(i / 20, i / 33, 2))

test('stays between 0 and 1, and really goes up and down', () => {
  const heights = walk(hills(4))
  assert.ok(Math.min(...heights) >= 0 && Math.max(...heights) <= 1)
  assert.ok(Math.max(...heights) - Math.min(...heights) > 0.3)
})

test('has no sudden steps', () => {
  const heights = walk(hills(4))
  for (let i = 1; i < heights.length; i++) assert.ok(Math.abs(heights[i] - heights[i - 1]) < 0.15)
})

test('is the same every time, but different for another seed', () => {
  assert.deepEqual(walk(hills(4)), walk(hills(4)))
  assert.notDeepEqual(walk(hills(4)), walk(hills(5)))
})
