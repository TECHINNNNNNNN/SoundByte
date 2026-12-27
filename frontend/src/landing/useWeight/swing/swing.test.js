import test from 'node:test'
import assert from 'node:assert/strict'
import { swing } from './swing.ts'

// every angle while somebody scrolls, at so many pictures per second
function watch(scrollSpeed, seconds, perSecond = 60) {
  const angles = []
  let now = { angle: 0, speed: 0 }
  for (let i = 0; i < seconds * perSecond; i++) {
    now = swing(now, scrollSpeed(i / perSecond), 1 / perSecond)
    angles.push(now.angle)
  }
  return angles
}

test('nothing moves when nobody scrolls', () => {
  assert.ok(watch(() => 0, 2).every((angle) => angle === 0))
})

test('a fast scroll swings it both ways, then it hangs still again', () => {
  const angles = watch((time) => (time < 0.4 ? 3000 : 0), 4)
  assert.ok(Math.max(...angles) > 2.5)
  assert.ok(Math.min(...angles) < -0.5)
  assert.equal(angles.at(-1), 0)
})

test('it never goes past 4 degrees, even when you scroll up and down like crazy', () => {
  const angles = watch((time) => (Math.floor(time * 2.4) % 2 ? 20000 : -20000), 10)
  assert.ok(angles.every((angle) => Math.abs(angle) <= 4))
})

test('it looks the same on slow and fast screens', () => {
  const scroll = (time) => (time < 0.4 ? 3000 : 0)
  const slow = Math.max(...watch(scroll, 2, 60))
  const fast = Math.max(...watch(scroll, 2, 120))
  assert.ok(Math.abs(slow - fast) < 0.3)
})
