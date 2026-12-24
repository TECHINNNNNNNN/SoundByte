import test from 'node:test'
import assert from 'node:assert/strict'
import { getPeriodStart } from './getPeriodStart.js'

const dec24 = new Date('2026-12-24T03:00:00Z')

test('reads the start date from the subscription item', () => {
  const subscription = { id: 'sub_1', items: { data: [{ current_period_start: dec24.getTime() / 1000 }] } }
  assert.deepEqual(getPeriodStart(subscription), dec24)
})

test('fails loudly when there is no start date', () => {
  assert.throws(() => getPeriodStart({ id: 'sub_1', items: { data: [{}] } }), /sub_1 has no start date/)
})
