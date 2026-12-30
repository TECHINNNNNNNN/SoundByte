import test from 'node:test'
import assert from 'node:assert/strict'
import { toOrder } from './toOrder.ts'

const draft = { title: 'Serie A', weekday: 'monday', time: '07:30' }

test('orders it for the day and time on the paper', () => {
  assert.deepEqual(toOrder(draft, 'Asia/Bangkok'), {
    title: 'Serie A',
    weekday: 'monday',
    preferredHour: 7,
    preferredMinute: 30,
    timezone: 'Asia/Bangkok',
    rightAway: false,
  })
})

test('without a time, the first one comes right away', () => {
  assert.equal(toOrder({ ...draft, weekday: null, time: null }, 'UTC').rightAway, true)
})
