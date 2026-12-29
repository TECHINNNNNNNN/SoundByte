import test from 'node:test'
import assert from 'node:assert/strict'
import { bend, COLUMNS } from './bend.ts'

const SWING = 1.8
const near = (a, b) => Math.abs(a - b) < 0.01

test('starts flat on the right and ends as far as it should swing', () => {
  const start = bend(0, SWING).at(-1)
  assert.ok(near(start.x, 1) && near(start.z, 0))

  const end = bend(1, SWING).at(-1)
  assert.ok(near(end.x, Math.cos(SWING)) && near(end.z, Math.sin(SWING)))
})

test('never goes into the book, tears off or turns too far', () => {
  for (let progress = 0; progress <= 1; progress += 0.01) {
    for (const row of [0, 0.5, 1]) {
      const page = bend(progress, SWING, row)
      assert.equal(page.length, COLUMNS + 1)
      assert.deepEqual([page[0].x, page[0].z], [0, 0])
      for (const { z, angle } of page) assert.ok(z >= 0 && angle >= 0 && angle <= SWING)
    }
  }
})

test('three quarters of a circle bring all of it behind the book', () => {
  for (const { x, z } of bend(1, 1.5 * Math.PI).slice(1)) assert.ok(near(x, 0) && z < 0)
})

test('the free edge lifts first, at the bottom corner, and lands last', () => {
  const angles = (progress, row) => bend(progress, SWING, row).map(({ angle }) => angle)
  const early = angles(0.2)
  assert.ok(early.at(-1) > early[0])
  assert.ok(angles(0.2, 1).at(-1) > angles(0.2, 0).at(-1))
  const late = angles(0.8)
  assert.ok(late.at(-1) < late[0])
})
