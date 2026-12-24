import test from 'node:test'
import assert from 'node:assert/strict'
import { planJustEnded } from './planJustEnded.js'

test('a paid or late plan that ends', () => {
  assert.equal(planJustEnded('active', 'canceled'), true)
  assert.equal(planJustEnded('past_due', 'canceled'), true)
  assert.equal(planJustEnded('past_due', 'unpaid'), true)
})

test('the same news again, or more news about an ended plan', () => {
  assert.equal(planJustEnded('canceled', 'canceled'), false)
  assert.equal(planJustEnded('unpaid', 'canceled'), false)
})

test('a plan that goes on, even if the card failed', () => {
  assert.equal(planJustEnded('active', 'active'), false)
  assert.equal(planJustEnded('active', 'past_due'), false)
})

test('the first message we ever get', () => {
  assert.equal(planJustEnded(undefined, 'canceled'), true)
  assert.equal(planJustEnded(undefined, 'active'), false)
})
