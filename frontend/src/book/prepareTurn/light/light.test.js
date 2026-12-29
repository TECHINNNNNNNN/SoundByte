import test from 'node:test'
import assert from 'node:assert/strict'
import { lightBelow, lightOnPage } from './light.ts'

const flat = [{ x: 0, z: 0, angle: 0 }, { x: 1, z: 0, angle: 0 }]
const upright = [{ x: 0, z: 0, angle: Math.PI / 2 }, { x: 0, z: 1, angle: Math.PI / 2 }]

test('a page that lies flat is as bright as in the photo', () => {
  assert.ok(Math.abs(lightOnPage(0, 'front') - 1) < 0.001)
  assert.ok(Math.abs(lightBelow(1.5, flat) - 1) < 0.001)
})

test('the side towards the lamp on the left is brighter than the back', () => {
  assert.ok(lightOnPage(1, 'front') > lightOnPage(1, 'back'))
})

test('a page that stands up throws its shadow to the right, softer further away', () => {
  assert.ok(lightBelow(0.1, upright) < lightBelow(0.8, upright))
  assert.ok(lightBelow(0.8, upright) < lightBelow(-0.8, upright))
  assert.ok(lightBelow(0.01, upright) > 0.3)
})
