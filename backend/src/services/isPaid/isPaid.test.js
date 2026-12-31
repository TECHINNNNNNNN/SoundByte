import test from 'node:test'
import assert from 'node:assert/strict'
import { plannedFor } from '../plannedFor/plannedFor.js'
import { isPaid } from './isPaid.js'

const show = { id: 'gold', nextGenerationAt: new Date('2026-12-31T02:00:00Z') }
const nextDay = { ...show, nextGenerationAt: new Date('2027-01-01T02:00:00Z') }
const making = new Map([['gold', { step: 1, paidFor: plannedFor(show) }]])

test('an episode is paid while it is being made, and the one after it is not', () => {
  assert.equal(isPaid(making, show), true)
  assert.equal(isPaid(making, nextDay), false)
  assert.equal(isPaid(new Map(), show), false)
})

test('an extra episode pays for no planned one', () => {
  assert.equal(isPaid(new Map([['gold', { step: 1, paidFor: null }]]), show), false)
})

test('works for a new show, and for one without a date', () => {
  assert.equal(isPaid(making, { nextGenerationAt: null }), false)
  const waiting = { id: 'gold', nextGenerationAt: null }
  assert.equal(isPaid(new Map([['gold', { paidFor: plannedFor(waiting) }]]), waiting), true)
})
