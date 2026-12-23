import test from 'node:test'
import assert from 'node:assert/strict'
import { paidFromReserved } from './paidFromReserved.js'

test("a month of scheduled episodes costs exactly what was set aside", () => {
  let used = 0
  let reserved = 32000
  for (let episode = 1; episode <= 4; episode++) {
    const fromReserved = paidFromReserved(8000, reserved, true)
    used += 8000
    reserved -= fromReserved
    assert.equal(used + reserved, 32000)
  }
  assert.equal(reserved, 0)
})

test('an extra episode leaves the reserved tokens alone', () => {
  assert.equal(paidFromReserved(8000, 32000, false), 0)
})

test('never takes more than what is left', () => {
  assert.equal(paidFromReserved(8000, 5000, true), 5000)
  assert.equal(paidFromReserved(8000, 0, true), 0)
})
