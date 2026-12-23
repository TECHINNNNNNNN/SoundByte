import test from 'node:test'
import assert from 'node:assert/strict'
import { dayThatFits } from './dayThatFits.js'

const JANUARY = 0, FEBRUARY = 1, APRIL = 3

test('keeps a day the month has', () => {
  assert.equal(dayThatFits(2027, JANUARY, 31), 31)
  assert.equal(dayThatFits(2027, FEBRUARY, 23), 23)
})

test('uses the last day of a month that is too short', () => {
  assert.equal(dayThatFits(2027, FEBRUARY, 31), 28)
  assert.equal(dayThatFits(2028, FEBRUARY, 31), 29) // leap year
  assert.equal(dayThatFits(2027, APRIL, 31), 30)
})

test('month 12 is January of the next year', () => {
  assert.equal(dayThatFits(2027, 12, 31), 31)
})
