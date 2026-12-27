import test from 'node:test'
import assert from 'node:assert/strict'
import { follow } from './follow.ts'

// from 0 to 100, at so many pictures per second
function watch(seconds, perSecond) {
  const places = [0]
  for (let i = 0; i < seconds * perSecond; i++) places.push(follow(places.at(-1), 100, 1000 / perSecond))
  return places
}

test('it is almost there after a third of a second, and never goes past', () => {
  const places = watch(1 / 3, 60)
  assert.ok(Math.abs(places.at(-1) - 95) < 1)
  assert.ok(places.every((place, i) => i === 0 || (place > places[i - 1] && place < 100)))
})

test('it is as fast on every screen', () => {
  assert.ok(Math.abs(watch(0.2, 60).at(-1) - watch(0.2, 120).at(-1)) < 0.001)
})
