import test from 'node:test'
import assert from 'node:assert/strict'
import { openSession } from './openSession.js'
import { hashToken } from '../../utils/hashToken/hashToken.js'
import { sessionOf } from '../../utils/accessToken/accessToken.js'

process.env.JWT_SECRET = 'test'

// Remembers the session it was asked to save
function fakeDb() {
  const db = { $transaction: steps => Promise.all(steps) }
  db.session = { create: async ({ data }) => { db.saved = data } }
  return db
}

test('gives back both tokens, and the database never sees them', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-30T09:00:00Z') })
  const db = fakeDb()
  const { accessToken, refreshToken } = await openSession(db, 'ann')

  assert.deepEqual(db.saved, {
    id: sessionOf(accessToken),
    sessionToken: hashToken(refreshToken),
    userId: 'ann',
    expires: new Date('2027-01-06T09:00:00Z'),
    replacesId: null
  })
  assert.ok(![accessToken, refreshToken].some(token => JSON.stringify(db.saved).includes(token)))
})

test('two logins never share a token', async () => {
  const [phone, laptop] = [await openSession(fakeDb(), 'ann'), await openSession(fakeDb(), 'ann')]
  assert.notEqual(phone.refreshToken, laptop.refreshToken)
  assert.notEqual(sessionOf(phone.accessToken), sessionOf(laptop.accessToken))
})

test('gives no login when something alongside it fails', async () => {
  const alongside = [Promise.reject(new Error('already gone'))]
  await assert.rejects(openSession(fakeDb(), 'ann', { alongside }), /already gone/)
})
