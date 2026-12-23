import test from 'node:test'
import assert from 'node:assert/strict'
import { getPeriodEnd } from './getPeriodEnd.js'

const jan1 = new Date('2027-01-01T00:00:00Z')

test('reads the end date from the subscription item', () => {
  const subscription = { id: 'sub_1', items: { data: [{ current_period_end: jan1.getTime() / 1000 }] } }
  assert.deepEqual(getPeriodEnd(subscription), jan1)
})

test('fails loudly when there is no end date', () => {
  assert.throws(() => getPeriodEnd({ id: 'sub_1', items: { data: [{}] } }), /sub_1 has no end date/)
})
