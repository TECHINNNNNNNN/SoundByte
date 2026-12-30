import test from 'node:test'
import assert from 'node:assert/strict'
import { deliveryTimeProblem } from './deliveryTimeProblem.js'

const problem = (preferredHour, preferredMinute) => deliveryTimeProblem({ preferredHour, preferredMinute })

test('allows every minute of the day', () => {
  assert.equal(problem(0, 0), null)
  assert.equal(problem(7, 5), null)
  assert.equal(problem(23, 59), null)
})

test('refuses anything else', () => {
  for (const wrong of [-1, 24, 7.5, '7', null, undefined, NaN, [7]]) {
    assert.match(problem(wrong, 0), /between 00:00 and 23:59/)
  }
  for (const wrong of [-1, 60, 0.5, '30', null, undefined]) {
    assert.match(problem(7, wrong), /between 00:00 and 23:59/)
  }
})

test('knows the days of the week, and that a show can do without one', () => {
  const on = weekday => deliveryTimeProblem({ preferredHour: 7, preferredMinute: 0, weekday })
  for (const fine of ['monday', 'sunday', null, undefined]) assert.equal(on(fine), null)
  for (const wrong of ['Monday', 'someday', '', 1, ['monday'], {}]) assert.match(on(wrong), /day of the week/)
})
