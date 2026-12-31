import test from 'node:test'
import assert from 'node:assert/strict'
import { planFrom } from './planFrom.js'

const at = time => new Date(`2027-01-04T${time}:00Z`)
const digest = { id: 'd1', nextGenerationAt: at('09:00') }

// `emailAt` belongs to the one episode this show has, or it has none
const db = emailAt => ({
  digestDelivery: { findFirst: async ({ where }) => emailAt > where.emailAt.gt ? { emailAt } : null }
})

test('from now when nothing is on its way', async () => {
  assert.deepEqual(await planFrom(db(), digest, { now: at('08:00') }), at('08:00'))
  assert.deepEqual(await planFrom(db(at('09:00')), digest, { now: at('09:10') }), at('09:10'))
})

test('from when it arrives, if it is made but not sent yet', async () => {
  const madeAlready = { ...digest, nextGenerationAt: new Date('2027-01-05T09:00:00Z') }
  assert.deepEqual(await planFrom(db(at('09:00')), madeAlready, { now: at('08:45') }), at('09:00'))
})

test('from when it arrives, if it is being made', async () => {
  assert.deepEqual(await planFrom(db(), digest, { isBeingMade: true, now: at('08:31') }), at('09:00'))
  assert.deepEqual(await planFrom(db(), digest, { isBeingMade: true, now: at('09:05') }), at('09:05'))
})

test('an extra one being made changes nothing', async () => {
  assert.deepEqual(await planFrom(db(), digest, { isBeingMade: true, now: at('07:00') }), at('07:00'))
})
