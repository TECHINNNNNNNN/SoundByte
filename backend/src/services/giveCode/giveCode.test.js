import test from 'node:test'
import assert from 'node:assert/strict'
import { giveCode } from './giveCode.js'

// The codes table in memory
function fakeDb() {
  const db = { codes: [] }
  db.verificationToken = {
    create: async ({ data }) => { db.codes.push(data) },
    deleteMany: async ({ where }) => { db.codes = db.codes.filter(({ expires }) => expires >= where.expires.lt) }
  }
  return db
}

test('keeps whose login it is for a minute, but never the code itself', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2027-01-01T09:00:00Z') })
  const db = fakeDb()
  const code = await giveCode(db, 'ann', 'challenge')
  assert.equal(db.codes[0].identifier, 'ann')
  assert.deepEqual(db.codes[0].expires, new Date('2027-01-01T09:01:00Z'))
  assert.equal(JSON.stringify(db.codes).includes(code), false)
})

test('every code is different, long, and fits in an address as it is', async () => {
  const db = fakeDb()
  const codes = [await giveCode(db, 'ann', 'challenge'), await giveCode(db, 'ann', 'challenge')]
  assert.notEqual(codes[0], codes[1])
  assert.equal(Buffer.from(codes[0], 'base64url').length, 32)
  assert.equal(encodeURIComponent(codes[0]), codes[0])
})

test('clears the codes nobody came back for, and leaves the new ones', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2027-01-01T09:00:00Z') })
  const db = fakeDb()
  await giveCode(db, 'ann', 'challenge')
  t.mock.timers.tick(30 * 1000)
  await giveCode(db, 'bob', 'challenge')
  t.mock.timers.tick(31 * 1000)
  await giveCode(db, 'joy', 'challenge')
  assert.deepEqual(db.codes.map(({ identifier }) => identifier), ['bob', 'joy'])
})
