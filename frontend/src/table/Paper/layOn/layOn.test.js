import assert from 'node:assert/strict'
import test from 'node:test'
import { layOn } from './layOn.ts'

const WINDOW = { width: 1000, height: 800 }
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`)

test('puts the top edge of the paper on the top edge of the spot', () => {
  const spot = { x: 300, y: 500, width: 250, height: 250, angle: 0 }
  const { x, y, scale, cut } = layOn(spot, { middle: 500, top: 100, width: 500, height: 500 }, WINDOW)
  assert.equal(scale, 0.5)
  assert.equal(cut, 0)
  near(500 + x, 300)
  near(400 + (100 - 400) * scale + y, 500)
})

test('cuts off what is longer than the spot', () => {
  const spot = { x: 300, y: 500, width: 250, height: 100, angle: 0 }
  assert.equal(layOn(spot, { middle: 500, top: 100, width: 500, height: 500 }, WINDOW).cut, 300)
})

test('a paper you scrolled lies there with the part you see', () => {
  const spot = { x: 300, y: 500, width: 250, height: 100, angle: 0 }
  const { y, scale, cut } = layOn(spot, { middle: 500, top: -200, width: 500, height: 900 }, WINDOW)
  near(400 + (0 - 400) * scale + y, 500)
  assert.equal(cut, 500)
})

test('still meets the spot when it is turned', () => {
  const spot = { x: 300, y: 500, width: 500, height: 500, angle: 90 }
  const { x, y } = layOn(spot, { middle: 500, top: 100, width: 500, height: 500 }, WINDOW)
  // The top edge is 300 above the middle, so after a quarter turn it's 300 to the right of it
  near(500 + 300 + x, 300)
  near(400 + y, 500)
})
