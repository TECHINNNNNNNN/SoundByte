import test from 'node:test'
import assert from 'node:assert/strict'
import { wear } from './wear.js'

const SIZE = 40

// A black square in the middle of nothing
function square() {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4)
  for (let y = 10; y < 30; y++) for (let x = 10; x < 30; x++) data[(y * SIZE + x) * 4 + 3] = 255
  return { data, width: SIZE, height: SIZE }
}

const pixel = (data, x, y) => [...data.slice((y * SIZE + x) * 4, (y * SIZE + x) * 4 + 4)]
const pen = { color: '#ab1f18', by: 4, bend: 0.1, strength: ink => ink }

test('writes in the colour of the pen, and leaves the rest empty', () => {
  const data = wear(square(), pen)
  assert.deepEqual(pixel(data, 20, 20), [0xab, 0x1f, 0x18, 255])
  assert.deepEqual(pixel(data, 1, 1), [0, 0, 0, 0])
})

test('bends the edges, but never far', () => {
  const data = wear(square(), pen)
  let moved = 0
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const before = square().data[(y * SIZE + x) * 4 + 3], after = data[(y * SIZE + x) * 4 + 3]
    if (before !== after) moved++
    if (x < 7 || x > 32 || y < 7 || y > 32) assert.equal(after, 0)
  }
  assert.ok(moved > 20)
})

test('lets the pen run thin', () => {
  const data = wear(square(), { ...pen, strength: ink => ink / 2 })
  assert.equal(pixel(data, 20, 20)[3], 128)
})
